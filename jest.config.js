module.exports = {
  preset: 'react-native',
  setupFiles: ['./jest.setup.js'],
  testPathIgnorePatterns: ['/node_modules/', '/website/'],
  moduleNameMapper: {
    '\\.tflite$': '<rootDir>/__mocks__/fileMock.js',
  },
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': 'babel-jest',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(jest-)?react-native|@react-native|@react-native-community|@react-navigation|react-native-paper|react-native-vector-icons|react-native-gesture-handler|react-native-safe-area-context|react-native-screens|react-native-fast-tflite|@op-engineering/op-sqlite)',
  ],
};
