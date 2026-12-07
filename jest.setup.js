/* eslint-env jest */
jest.mock('@notifee/react-native', () =>
  require('@notifee/react-native/jest-mock'),
);
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
// react-native-mmkv v3 switches to its built-in in-memory mock under Jest.
