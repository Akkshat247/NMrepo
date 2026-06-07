import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import { spacing, typography, radius, shadow, tintForColor, transition, noOutline } from '../theme/theme';
import { NotesAPI, TagsAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/DialogProvider';
import NoteCard from '../components/NoteCard';
import EmptyState from '../components/EmptyState';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import TagManager from '../components/TagManager';

function columnsForWidth(w) {
  if (w >= 1280) return 4;
  if (w >= 940) return 3;
  if (w >= 640) return 2;
  return 1;
}

/** pinned first, then most-recently-edited, then newest id. */
function sortNotes(arr) {
  return [...arr].sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    if (a.updatedAt !== b.updatedAt) return a.updatedAt < b.updatedAt ? 1 : -1;
    return b.id - a.id;
  });
}

export default function DashboardScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { user, logout } = useAuth();
  const { confirm, notify } = useDialog();
  const { width } = useWindowDimensions();

  const [notes, setNotes] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'untagged' | tagId(number)
  const [managing, setManaging] = useState(false);

  const load = useCallback(async () => {
    try {
      const [noteData, tagData] = await Promise.all([NotesAPI.list(), TagsAPI.list()]);
      setNotes(noteData);
      setTags(tagData);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const reloadTags = useCallback(async () => {
    try {
      const [tagData, noteData] = await Promise.all([TagsAPI.list(), NotesAPI.list()]);
      setTags(tagData);
      setNotes(noteData); // notes may have been untagged by a tag deletion
      // If the active filter pointed at a tag that no longer exists, reset it.
      setFilter((f) => (typeof f === 'number' && !tagData.some((t) => t.id === f) ? 'all' : f));
    } catch (e) {
      notify('Could not refresh tags', e.message);
    }
  }, [notify]);

  const onCreate = async () => {
    if (creating) return;
    setCreating(true);
    try {
      // Pre-tag the new note when a specific tag filter is active.
      const note = await NotesAPI.create({ title: '', content: '' });
      if (typeof filter === 'number') {
        await NotesAPI.setTag(note.id, filter).catch(() => {});
      }
      navigation.navigate('NoteEditor', { noteId: note.id, isNew: true });
    } catch (e) {
      notify('Could not create note', e.message);
    } finally {
      setCreating(false);
    }
  };

  const onDelete = async (note) => {
    const ok = await confirm({
      title: 'Delete note?',
      message: `"${note.title?.trim() || 'Untitled'}" will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    const prev = notes;
    setNotes((n) => n.filter((x) => x.id !== note.id));
    try {
      await NotesAPI.remove(note.id);
    } catch (e) {
      setNotes(prev);
      notify('Could not delete note', e.message);
    }
  };

  const onTogglePin = async (note) => {
    const next = !note.pinned;
    setNotes((n) => sortNotes(n.map((x) => (x.id === note.id ? { ...x, pinned: next } : x))));
    try {
      await NotesAPI.setPin(note.id, next);
    } catch (e) {
      setNotes((n) => sortNotes(n.map((x) => (x.id === note.id ? { ...x, pinned: note.pinned } : x))));
      notify('Could not update pin', e.message);
    }
  };

  const confirmLogout = async () => {
    const ok = await confirm({
      title: 'Log out?',
      message: 'You can always log back in.',
      confirmLabel: 'Log out',
      destructive: true,
    });
    if (ok) logout();
  };

  const tagById = useMemo(() => {
    const map = {};
    tags.forEach((t) => (map[t.id] = t));
    return map;
  }, [tags]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      const hay = `${n.title || ''} ${n.content || ''}`.toLowerCase();
      if (q && !hay.includes(q)) return false;
      if (filter === 'all') return true;
      if (filter === 'untagged') return n.tagId == null;
      return n.tagId === filter;
    });
  }, [notes, query, filter]);

  const cols = columnsForWidth(width);
  const columns = useMemo(() => {
    const buckets = Array.from({ length: cols }, () => []);
    visible.forEach((note, i) => buckets[i % cols].push({ note, index: i }));
    return buckets;
  }, [visible, cols]);

  const firstName = (user?.name || '').split(' ')[0] || 'there';
  const pinnedCount = notes.filter((n) => n.pinned).length;

  // On narrow (phone) widths the search moves to its own row and the wordmark
  // is dropped so the top bar never crowds.
  const compact = width < 720;
  const searchBox = (
    <View style={[styles.searchWrap, compact && styles.searchWrapFull]}>
      <Text style={styles.searchIcon}>🔍</Text>
      <TextInput
        style={styles.search}
        value={query}
        onChangeText={setQuery}
        placeholder="search your notes…"
        placeholderTextColor={colors.textFaint}
      />
    </View>
  );

  const Chip = ({ active, onPress, children, dotColor, dotTint }) => (
    <Pressable
      onPress={onPress}
      style={({ hovered, pressed }) => [
        styles.chip,
        active && styles.chipActive,
        hovered && !active && styles.chipHover,
        pressed && styles.pressed,
      ]}
    >
      {dotColor ? <View style={[styles.chipDot, { backgroundColor: dotColor, borderColor: dotTint }]} /> : null}
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{children}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.nav}>
        <View style={styles.navRow}>
          <Logo size={24} showWordmark={!compact} />
          {compact ? <View style={styles.flexSpacer} /> : searchBox}
          <ThemeToggle />
          <Pressable
            onPress={confirmLogout}
            style={({ hovered, pressed }) => [styles.logoutBtn, hovered && styles.logoutHover, pressed && styles.pressed]}
            hitSlop={8}
          >
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </View>
        {compact ? searchBox : null}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.greeting}>hey {firstName} 👋</Text>
        <Text style={styles.meta}>
          {notes.length} note{notes.length === 1 ? '' : 's'} · {tags.length} tag{tags.length === 1 ? '' : 's'}
          {pinnedCount > 0 ? ` · ${pinnedCount} pinned 📌` : ''}
        </Text>

        <View style={styles.controls}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipsScroll}>
            <Chip active={filter === 'all'} onPress={() => setFilter('all')}>all</Chip>
            {tags.map((t) => (
              <Chip
                key={t.id}
                active={filter === t.id}
                onPress={() => setFilter(t.id)}
                dotColor={t.color}
                dotTint={tintForColor(t.color)}
              >
                {t.name}
              </Chip>
            ))}
            <Chip active={filter === 'untagged'} onPress={() => setFilter('untagged')}>untagged</Chip>
            <Pressable
              onPress={() => setManaging(true)}
              style={({ hovered, pressed }) => [styles.manageChip, hovered && styles.chipHover, pressed && styles.pressed]}
            >
              <Text style={styles.manageText}>✎ tags</Text>
            </Pressable>
          </ScrollView>

          <Pressable
            onPress={onCreate}
            style={({ hovered, pressed }) => [styles.newBtn, hovered && styles.newBtnHover, pressed && styles.pressed]}
          >
            {creating ? (
              <ActivityIndicator color={colors.primaryText} size="small" />
            ) : (
              <Text style={styles.newBtnText}>＋ New note</Text>
            )}
          </Pressable>
        </View>

        {error ? (
          <Pressable onPress={load} style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}  ·  Tap to retry</Text>
          </Pressable>
        ) : null}

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primaryDark} size="large" />
          </View>
        ) : visible.length === 0 ? (
          <EmptyState
            title={notes.length === 0 ? 'No notes yet' : 'Nothing here'}
            subtitle={
              notes.length === 0
                ? 'Tap “New note” to start your second brain. It saves automatically as you type.'
                : 'No notes match this tag or search. Try another filter.'
            }
          />
        ) : (
          <View style={styles.board}>
            {columns.map((bucket, ci) => (
              <View key={ci} style={styles.column}>
                {bucket.map(({ note, index }) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    index={index}
                    tag={note.tagId ? tagById[note.tagId] : null}
                    onPress={() => navigation.navigate('NoteEditor', { noteId: note.id })}
                    onDelete={() => onDelete(note)}
                    onTogglePin={() => onTogglePin(note)}
                  />
                ))}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <TagManager
        visible={managing}
        tags={tags}
        onClose={() => setManaging(false)}
        onChanged={reloadTags}
      />
    </SafeAreaView>
  );
}

function makeStyles(c) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.bg },
    center: { paddingTop: 80, alignItems: 'center' },

    nav: {
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.md,
      backgroundColor: c.surface,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    navRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    flexSpacer: { flex: 1 },
    searchWrap: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.inputBg,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: c.border,
      paddingHorizontal: spacing.lg,
      height: 40,
      maxWidth: 520,
      alignSelf: 'center',
    },
    searchWrapFull: { flex: 0, width: '100%', maxWidth: '100%', alignSelf: 'stretch', marginTop: spacing.md },
    searchIcon: { fontSize: 13, marginRight: spacing.sm, opacity: 0.5 },
    search: { flex: 1, ...typography.body, color: c.text, height: '100%', ...noOutline },
    logoutBtn: {
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.borderStrong,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      borderRadius: radius.pill,
      ...transition(150),
    },
    logoutHover: { backgroundColor: c.surfaceAlt, transform: [{ translateY: -1 }] },
    logoutText: { ...typography.caption, color: c.textMuted, fontWeight: '700' },

    scroll: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: 80 },
    greeting: { ...typography.display, color: c.text },
    meta: { ...typography.body, color: c.textMuted, marginTop: 4 },

    controls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: spacing.xl,
      marginBottom: spacing.xl,
      gap: spacing.lg,
    },
    chipsScroll: { flex: 1 },
    chips: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', paddingRight: spacing.sm },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: spacing.lg,
      paddingVertical: 7,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: c.border,
      backgroundColor: c.surface,
      ...transition(150),
    },
    chipHover: { backgroundColor: c.surfaceAlt, borderColor: c.borderStrong, transform: [{ translateY: -1 }] },
    chipActive: { backgroundColor: c.text, borderColor: c.text },
    chipText: { ...typography.caption, color: c.textMuted, fontWeight: '700' },
    chipTextActive: { color: c.bg },
    chipDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1 },
    manageChip: {
      paddingHorizontal: spacing.lg,
      paddingVertical: 7,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: c.borderStrong,
      backgroundColor: c.surface,
      ...transition(150),
    },
    manageText: { ...typography.caption, color: c.textMuted, fontWeight: '800' },

    newBtn: {
      backgroundColor: c.primary,
      borderWidth: 1.5,
      borderColor: c.primaryDark,
      paddingHorizontal: spacing.lg,
      paddingVertical: 8,
      borderRadius: radius.pill,
      ...transition(150),
      ...shadow.soft,
    },
    newBtnHover: { transform: [{ translateY: -1 }], ...shadow.raise },
    newBtnText: { ...typography.caption, color: c.primaryText, fontWeight: '800' },

    pressed: { transform: [{ scale: 0.96 }] },

    board: { flexDirection: 'row', gap: spacing.lg },
    column: { flex: 1 },

    errorBanner: { backgroundColor: 'rgba(229,86,75,0.12)', borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.lg },
    errorText: { ...typography.caption, color: c.danger, textAlign: 'center' },
  });
}
