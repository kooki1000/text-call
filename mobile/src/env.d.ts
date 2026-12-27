/// <reference types="expo/types" />

// Metro turns a sound into an asset number.
declare module "*.wav" {
  const asset: number;
  export default asset;
}
