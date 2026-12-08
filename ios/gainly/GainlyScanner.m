@import React;

// Registers the Swift GainlyScanner class with React Native.
@interface RCT_EXTERN_MODULE(GainlyScanner, NSObject)
RCT_EXTERN_METHOD(scan:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
@end
