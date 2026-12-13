import {ScrollView, View} from 'react-native';

import {ScreenShell} from '@/components/ScreenShell/ScreenShell';
import {CharacterPicker} from '@/mascot';
import {ListGroup} from '@/ui/components/List';
import {ThemePicker} from '@/ui/components/ThemePicker';

/** What shows on screen: companion and theme. */
export function AppearanceScreen() {
  return (
    <ScreenShell title="Appearance" leading="back">
      <ScrollView contentContainerStyle={{paddingHorizontal: 16, paddingBottom: 40}}>
        <ListGroup label="Companion">
          <View style={{padding: 16}}>
            <CharacterPicker size={52} />
          </View>
        </ListGroup>
        <ListGroup label="Theme">
          <View style={{padding: 16}}>
            <ThemePicker />
          </View>
        </ListGroup>
      </ScrollView>
    </ScreenShell>
  );
}
