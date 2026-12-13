import {Text, View} from 'react-native';

import {Sheet} from '@/components/Sheet/Sheet';
import {SelectChip} from '@/ui/components/Primitives';
import {designTokens} from '@/ui/designTokens';

type Option<T extends string> = {label: string; value: T};

type Props<S extends string, F extends string> = {
  visible: boolean;
  onClose: () => void;
  sortOptions: Option<S>[];
  sort: S;
  onSort: (value: S) => void;
  /** Leave out when the screen shows its own filter control. */
  filterOptions?: Option<F>[];
  filter?: F;
  onFilter?: (value: F) => void;
};

function Row<T extends string>({label, options, value, onChange}: {label: string; options: Option<T>[]; value: T; onChange: (v: T) => void}) {
  return (
    <View style={{gap: 12}}>
      <Text style={{color: designTokens.textSecondary, fontSize: 13}}>{label}</Text>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {options.map(o => (
          <SelectChip key={o.value} label={o.label} active={o.value === value} onPress={() => onChange(o.value)} />
        ))}
      </View>
    </View>
  );
}

/** Sort (+ optional filter) in one sheet; changes apply immediately. */
export function ListOptionsSheet<S extends string, F extends string = never>(props: Props<S, F>) {
  const {filterOptions, filter, onFilter} = props;
  return (
    <Sheet visible={props.visible} onClose={props.onClose} title={filterOptions ? 'Sort & filter' : 'Sort'}>
      <View style={{paddingHorizontal: 20, paddingBottom: 20, gap: 24}}>
        <Row label="Sort by" options={props.sortOptions} value={props.sort} onChange={props.onSort} />
        {filterOptions && filter !== undefined && onFilter ? <Row label="Show" options={filterOptions} value={filter} onChange={onFilter} /> : null}
      </View>
    </Sheet>
  );
}
