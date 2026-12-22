import withAndroidVersionCode from '../withAndroidVersionCode';

const config = {
  name: 'ChordSet',
  slug: 'chordset',
  android: { package: 'com.chordset.app', versionCode: 1 },
};

describe('withAndroidVersionCode', () => {
  afterEach(() => {
    delete process.env.CHORDSET_VERSION_CODE;
  });

  it('keeps app.json when the variable is not set', () => {
    expect(withAndroidVersionCode(config).android.versionCode).toBe(1);
  });

  it('uses the number given by CI', () => {
    process.env.CHORDSET_VERSION_CODE = '4201';
    expect(withAndroidVersionCode({ ...config }).android).toEqual({
      package: 'com.chordset.app',
      versionCode: 4201,
    });
  });

  it.each(['abc', '0', '1.5', '2100000001'])('refuses %s', (value) => {
    process.env.CHORDSET_VERSION_CODE = value;
    expect(() => withAndroidVersionCode({ ...config })).toThrow('invalid CHORDSET_VERSION_CODE');
  });
});
