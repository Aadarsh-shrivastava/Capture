import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { GroupPage, GroupsListScreen } from '@/groups';
import { EditItemTypeScreen, ItemTypesScreen } from '@/itemTypes';
import { AppearanceScreen } from '@/screens/AppearanceScreen/AppearanceScreen';
import { SearchScreen } from '@/search';
import { CaptureScreen } from '@/capture/CaptureScreen';
import { CreateItemScreen } from '@/screens/CreateItemScreen/CreateItemScreen';
import { FocusScreen } from '@/screens/FocusScreen/FocusScreen';
import { ItemDetailScreen } from '@/screens/ItemDetailScreen/ItemDetailScreen';
import { ItemsScreen } from '@/screens/ItemsScreen/ItemsScreen';
import { ListScreen } from '@/screens/ListScreen/ListScreen';
import { ProfileScreen } from '@/profile';
import { SettingsScreen } from '@/screens/SettingsScreen/SettingsScreen';
import { ThoughtsScreen } from '@/screens/ThoughtsScreen/ThoughtsScreen';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {/* Today, Thoughts and Library are the tab bar's roots: switching resets the stack, no animation. */}
      <Stack.Screen name="Focus" options={{animation: 'none'}} component={FocusScreen} />
      <Stack.Screen name="Thoughts" options={{animation: 'none'}} component={ThoughtsScreen} />
      <Stack.Screen name="Library" options={{animation: 'none'}} component={ItemsScreen} />
      <Stack.Screen name="CreateItem" component={CreateItemScreen} />
      <Stack.Screen name="LibraryList" component={ListScreen} />
      <Stack.Screen name="Groups" component={GroupsListScreen} />
      <Stack.Screen name="ItemDetail" component={ItemDetailScreen} />
      <Stack.Screen name="GroupDetail" component={GroupPage} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Search" component={SearchScreen} />
      <Stack.Screen name="Capture" options={{ presentation: 'modal' }} component={CaptureScreen} />
      <Stack.Screen name="ItemTypes" component={ItemTypesScreen} />
      <Stack.Screen name="Appearance" component={AppearanceScreen} />
      <Stack.Screen name="EditItemType" component={EditItemTypeScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
    </Stack.Navigator>
  );
}
