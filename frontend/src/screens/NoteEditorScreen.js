import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { spacing, typography, radius, shadow, transition, noOutline } from '../theme/theme';
import { NotesAPI, TagsAPI } from '../api/client';
import { dateTime } from '../utils/date';
import { useDialog } from '../components/DialogProvider';
import TagPicker from '../components/TagPicker';

const AUTOSAVE_DELAY = 700;

const STATUS = { IDLE: 'idle', TYPING: 'typing', SAVING: 'saving', SAVED: 'saved', ERROR: 'error' };

export default function NoteEditorScreen({ route, navigation }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { notify } = useDialog();
  const { noteId, isNew = false } = route.params || {};

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(STATUS.IDLE);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [tags, setTags] = useState([]);
  const [tagId, setTagId] = useState(null);

  const debounceRef = useRef(null);
  const lastSavedRef = useRef({ title: '', content: '' });
  const latestRef = useRef({ title: '', content: '' });
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    (async () => {
      try {
        const note = await NotesAPI.get(noteId);
        if (!mountedRef.current) return;
        const displayTitle = note.title === 'Untitled' ? '' : note.title || '';
        setTitle(displayTitle);
        setContent(note.content || '');
        setUpdatedAt(note.updatedAt);
        setTagId(note.tagId ?? null);
        lastSavedRef.current = { title: note.title || '', content: note.content || '' };
        latestRef.current = { title: displayTitle, content: note.content || '' };
      } catch (e) {
        notify('Could not open note', e.message);
        navigation.goBack();
      } finally {
        if (mountedRef.current) setLoading(false);
      }
    })();
    return () => {
      mountedRef.current = false;
    };
  }, [noteId, navigation, notify]);

  // Load the user's tags for the picker.
  useEffect(() => {
    TagsAPI.list()
      .then((t) => mountedRef.current && setTags(t))
      .catch(() => {});
  }, []);

  // Assign/clear this note's tag (optimistic).
  const onChangeTag = async (nextTagId) => {
    const prev = tagId;
    setTagId(nextTagId);
    try {
      await NotesAPI.setTag(noteId, nextTagId);
    } catch (e) {
      setTagId(prev);
      notify('Could not update tag', e.message);
    }
  };

  const save = useCallback(async () => {
    const { title: t, content: c } = latestRef.current;
    const payloadTitle = t.trim() || 'Untitled';

    if (payloadTitle === (lastSavedRef.current.title || '') && c === (lastSavedRef.current.content || '')) {
      return;
    }

    setStatus(STATUS.SAVING);
    try {
      const note = await NotesAPI.update(noteId, { title: payloadTitle, content: c });
      lastSavedRef.current = { title: note.title, content: note.content };
      if (mountedRef.current) {
        setUpdatedAt(note.updatedAt);
        setStatus(STATUS.SAVED);
      }
    } catch (e) {
      if (mountedRef.current) setStatus(STATUS.ERROR);
    }
  }, [noteId]);

  const scheduleSave = useCallback(() => {
    setStatus(STATUS.TYPING);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(save, AUTOSAVE_DELAY);
  }, [save]);

  const onChangeTitle = (text) => {
    setTitle(text);
    latestRef.current = { ...latestRef.current, title: text };
    scheduleSave();
  };
  const onChangeContent = (text) => {
    setContent(text);
    latestRef.current = { ...latestRef.current, content: text };
    scheduleSave();
  };

  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      const { title: t, content: c } = latestRef.current;
      const isEmpty = !t.trim() && !c.trim();

      if (isNew && isEmpty) {
        NotesAPI.remove(noteId).catch(() => {});
      } else {
        const changed =
          (t.trim() || 'Untitled') !== (lastSavedRef.current.title || '') ||
          c !== (lastSavedRef.current.content || '');
        if (changed) save();
      }
    });
    return unsub;
  }, [navigation, isNew, noteId, save]);

  const statusLabel = {
    [STATUS.IDLE]: updatedAt ? `edited ${dateTime(updatedAt)}` : 'auto-save on',
    [STATUS.TYPING]: 'typing…',
    [STATUS.SAVING]: 'saving…',
    [STATUS.SAVED]: 'all changes saved',
    [STATUS.ERROR]: 'save failed — retrying on exit',
  }[status];

  const statusColor =
    status === STATUS.ERROR ? colors.danger : status === STATUS.SAVED ? colors.primaryDark : colors.textMuted;

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primaryDark} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={10}
          style={({ hovered, pressed }) => [
            styles.backBtn,
            hovered && styles.backHover,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.backText}>‹  notes</Text>
        </Pressable>

        <View style={styles.statusRow}>
          {status === STATUS.SAVING ? (
            <ActivityIndicator size="small" color={colors.textMuted} style={{ marginRight: 6 }} />
          ) : (
            <View style={[styles.dot, { backgroundColor: statusColor }]} />
          )}
          <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.sheet}>
            <TagPicker tags={tags} value={tagId} onChange={onChangeTag} />
            <TextInput
              style={styles.titleInput}
              value={title}
              onChangeText={onChangeTitle}
              placeholder="Title"
              placeholderTextColor={colors.textFaint}
              multiline
            />
            <TextInput
              style={styles.contentInput}
              value={content}
              onChangeText={onChangeContent}
              placeholder="start writing…"
              placeholderTextColor={colors.textFaint}
              multiline
              textAlignVertical="top"
              autoFocus={isNew}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function makeStyles(c) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.editorBg },
    flex: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.md,
      backgroundColor: c.surface,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    backBtn: {
      paddingVertical: 6,
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      backgroundColor: c.inputBg,
      borderWidth: 1.5,
      borderColor: c.border,
      ...transition(150),
    },
    backHover: { backgroundColor: c.surfaceAlt, transform: [{ translateX: -2 }] },
    pressed: { transform: [{ scale: 0.96 }] },
    backText: { ...typography.caption, color: c.text, fontWeight: '700' },
    statusRow: { flexDirection: 'row', alignItems: 'center' },
    dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
    statusText: { ...typography.caption, fontWeight: '700' },
    scroll: { padding: spacing.xl, paddingBottom: 120, alignItems: 'center' },
    sheet: {
      width: '100%',
      maxWidth: 720,
      backgroundColor: c.editorSheet,
      borderRadius: radius.lg,
      borderWidth: 1.5,
      borderColor: c.border,
      padding: spacing.xl,
      minHeight: 480,
      ...shadow.card,
    },
    titleInput: { ...typography.display, color: c.text, paddingVertical: spacing.sm, ...noOutline },
    contentInput: {
      ...typography.body,
      fontSize: 17,
      lineHeight: 26,
      color: c.text,
      marginTop: spacing.md,
      minHeight: 320,
      ...noOutline,
    },
  });
}
