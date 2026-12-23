import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from './icon';
import { display, toast, useTheme, type Tint } from './theme';

const kinds = StyleSheet.create({
  title: { fontFamily: display, fontSize: 32, lineHeight: 36 },
  heading: { fontFamily: display, fontSize: 21, lineHeight: 26 },
  body: { fontSize: 17, lineHeight: 23 },
  strong: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  small: { fontSize: 14, lineHeight: 19 },
});

export function Txt({
  kind = 'body',
  color,
  style,
  ...props
}: TextProps & { kind?: keyof typeof kinds; color?: string }) {
  const t = useTheme();
  return <Text {...props} style={[kinds[kind], { color: color ?? (kind === 'small' ? t.muted : t.ink) }, style]} />;
}

/** Coloured top of every screen. */
export function Header({
  title,
  tint = toast,
  back,
  actions,
  children,
}: {
  title: string;
  tint?: Tint;
  /** Where to go when the app was opened directly on this screen. */
  back?: () => void;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: tint.bg, paddingTop: insets.top }}>
      <StatusBar style={tint.fg === '#FFFFFF' ? 'light' : 'dark'} />
      <View style={[styles.column, styles.header]}>
        <View style={styles.headerBar}>
          {back ? (
            <IconButton
              icon="back"
              label="Volver"
              color={tint.fg}
              onPress={() => (router.canGoBack() ? router.back() : back())}
            />
          ) : (
            <View />
          )}
          <View style={styles.row}>{actions}</View>
        </View>
        <Txt kind="title" color={tint.fg} accessibilityRole="header" numberOfLines={2} style={styles.headerTitle}>
          {title}
        </Txt>
        {children}
      </View>
    </View>
  );
}

/** Scrolling content under the header. `footer` stays fixed at the bottom. */
export function Page({ header, footer, children }: { header?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {header}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.column, styles.content, !footer && { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

export function Button({
  title,
  onPress,
  disabled,
  icon,
  kind = 'primary',
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: IconName;
  kind?: 'primary' | 'soft' | 'danger';
}) {
  const t = useTheme();
  const bg = { primary: t.primary, soft: t.soft, danger: 'transparent' }[kind];
  const fg = { primary: t.onPrimary, soft: t.onSoft, danger: t.danger }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 },
      ]}>
      {icon && <Icon name={icon} color={fg} size={20} />}
      <Txt kind="strong" color={fg} style={{ flexShrink: 1, textAlign: 'center' }}>
        {title}
      </Txt>
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  color,
  disabled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.iconButton, { opacity: disabled ? 0.4 : pressed ? 0.5 : 1 }]}>
      <Icon name={icon} color={color ?? t.muted} />
    </Pressable>
  );
}

export function Input({ style, ...props }: TextInputProps) {
  const t = useTheme();
  return (
    <TextInput
      placeholderTextColor={t.muted}
      {...props}
      style={[styles.input, { backgroundColor: t.bg, borderColor: t.line, color: t.ink }, style]}
    />
  );
}

export function Card({ children, onPress, label }: { children: ReactNode; onPress?: () => void; label?: string }) {
  const t = useTheme();
  const base = [styles.card, { backgroundColor: t.surface, borderColor: t.line }];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [...base, pressed && { opacity: 0.7 }]}>
      {children}
    </Pressable>
  );
}

export function OfflineNotice({ text = 'Sin conexión. Ves lo último que se guardó.' }: { text?: string }) {
  const t = useTheme();
  return (
    <View style={[styles.notice, { backgroundColor: t.soft }]} accessibilityLiveRegion="polite">
      <Icon name="offline" color={t.onSoft} size={20} />
      <Txt kind="small" color={t.onSoft} style={{ flex: 1 }}>
        {text}
      </Txt>
    </View>
  );
}

export function Empty({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  const t = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: t.soft }]}>
        <Icon name={icon} color={t.onSoft} size={34} />
      </View>
      <Txt kind="heading" style={{ textAlign: 'center' }}>
        {title}
      </Txt>
      <Txt color={t.muted} style={{ textAlign: 'center' }}>
        {text}
      </Txt>
    </View>
  );
}

export function Loading() {
  const t = useTheme();
  return <ActivityIndicator color={t.primary} size="large" style={{ marginTop: 48 }} accessibilityLabel="Cargando" />;
}

export const styles = StyleSheet.create({
  column: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  header: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 20 },
  headerBar: { flexDirection: 'row', justifyContent: 'space-between', minHeight: 44, marginHorizontal: -10 },
  headerTitle: { marginTop: 6 },
  content: { padding: 16, gap: 12, flexGrow: 1 },
  button: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 52, borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, fontSize: 17 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notice: { borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 36, paddingHorizontal: 24 },
  emptyIcon: { width: 72, height: 72, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
});
