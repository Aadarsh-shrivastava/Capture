import { Text, View } from 'react-native';

import { designTokens } from '@/ui/designTokens';

type SectionHeaderProps = {
  label: string;
  trailing?: string;
};

export function SectionHeader({ label, trailing }: SectionHeaderProps) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 8,
      }}
    >
      <Text
        style={{
          color: designTokens.textSecondary,
          fontSize: 13,
        }}
      >
        {label}
      </Text>
      {trailing ? (
        <Text style={{ color: designTokens.textTertiary, fontSize: 13 }}>{trailing}</Text>
      ) : null}
    </View>
  );
}
