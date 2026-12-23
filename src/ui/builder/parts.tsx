import { useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useBuilderStore } from '@/builder/store';

import { Body, Button, ErrorText, Field, Screen, useColors } from '../kit';
import { Spacing } from '../theme';

/** Shown until the draft has loaded, or instead of it when it can't be. */
export function DraftUnavailable({ problem }: { problem: string | null }) {
  return <Screen>{problem ? <Body muted>{problem}</Body> : null}</Screen>;
}

/** Tells the author that their latest edit isn't on the device yet. */
export function SaveStatus() {
  return <ErrorText>{useBuilderStore((s) => s.saveError)}</ErrorText>;
}

/** A text field that can't go over its limit. Long texts show how much of it is used. */
export function LimitedField({
  label,
  value,
  max,
  onChange,
  multiline,
  error,
  placeholder,
}: {
  label: string;
  value: string;
  max: number;
  onChange: (text: string) => void;
  multiline?: boolean;
  error?: string | null;
  placeholder?: string;
}) {
  const colors = useColors();
  return (
    <View>
      <Field
        label={label}
        value={value}
        onChangeText={onChange}
        onEndEditing={() => void useBuilderStore.getState().flush()}
        maxLength={max}
        multiline={multiline}
        placeholder={placeholder}
        error={error}
      />
      {multiline ? (
        <Text
          accessibilityLabel={`${label}: ${value.length} of ${max} characters`}
          style={[styles.counter, { color: colors.textSecondary }]}
        >
          {value.length} / {max}
        </Text>
      ) : null}
    </View>
  );
}

/** Edits a short list of texts, such as tags or authors. */
export function TextList({
  label,
  itemLabel,
  items,
  maxItems,
  maxLength,
  onChange,
  error,
}: {
  label: string;
  /** What one item is called, such as `tag`. */
  itemLabel: string;
  items: string[];
  maxItems: number;
  maxLength: number;
  onChange: (items: string[]) => void;
  error?: string | null;
}) {
  const colors = useColors();
  const [text, setText] = useState('');
  // Read by `add`, which leaving the field and pressing Add can both call for one entry.
  const typed = useRef('');

  function type(value: string) {
    typed.current = value;
    setText(value);
  }
  function add() {
    const item = typed.current.trim();
    type('');
    if (item && !items.includes(item)) onChange([...items, item]);
  }

  return (
    <View style={styles.list}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label} ({items.length} of {maxItems})
      </Text>
      {items.map((item) => (
        <View key={item} style={[styles.item, { backgroundColor: colors.backgroundElement }]}>
          <Text style={[styles.itemText, { color: colors.text }]}>{item}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${itemLabel} ${item}`}
            hitSlop={12}
            onPress={() => onChange(items.filter((other) => other !== item))}
          >
            <Text style={[styles.itemText, { color: colors.danger }]}>Remove</Text>
          </Pressable>
        </View>
      ))}
      {items.length < maxItems ? (
        <>
          <Field
            label={`New ${itemLabel}`}
            value={text}
            onChangeText={type}
            onEndEditing={add}
            maxLength={maxLength}
            returnKeyType="done"
          />
          <Button title={`Add ${itemLabel}`} variant="secondary" onPress={add} />
        </>
      ) : null}
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

/** A whole number changed with − and + buttons, so it can't leave its range. */
export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const colors = useColors();
  const step = (by: number, sign: string, name: string) => {
    const next = value + by;
    const disabled = next < min || next > max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name} ${label}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onChange(next)}
        style={[
          styles.step,
          { backgroundColor: colors.backgroundElement, opacity: disabled ? 0.4 : 1 },
        ]}
      >
        <Text style={[styles.stepText, { color: colors.text }]}>{sign}</Text>
      </Pressable>
    );
  };
  return (
    <View style={styles.stepper}>
      <Text style={[styles.stepLabel, { color: colors.text }]}>{label}</Text>
      {step(-1, '−', 'Decrease')}
      <Text
        accessibilityLabel={`${label}: ${value}`}
        style={[styles.stepText, styles.stepValue, { color: colors.text }]}
      >
        {value}
      </Text>
      {step(1, '+', 'Increase')}
    </View>
  );
}

export function Group({ children }: { children: ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

const styles = StyleSheet.create({
  counter: { fontSize: 13, textAlign: 'right', marginTop: Spacing.one },
  list: { gap: Spacing.two },
  label: { fontSize: 14, fontWeight: '600' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: 10,
    paddingHorizontal: Spacing.three,
    minHeight: 48,
  },
  itemText: { fontSize: 16, flexShrink: 1, flexGrow: 0, marginRight: 'auto' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  stepLabel: { flex: 1, fontSize: 17 },
  step: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { fontSize: 22, fontWeight: '600' },
  stepValue: { minWidth: 32, textAlign: 'center' },
  group: { gap: Spacing.three },
});
