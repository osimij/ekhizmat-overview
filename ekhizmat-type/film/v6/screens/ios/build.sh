#!/bin/bash
set -e; cd "$(dirname "$0")"; O=../../build/EK.app; rm -rf $O; mkdir -p $O; SDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
xcrun --sdk iphonesimulator swiftc -parse-as-library -O -swift-version 5 -target arm64-apple-ios26.0-simulator -sdk "$SDK" App.swift -o $O/EK
cat > $O/Info.plist <<'P'
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>tj.navtech.ekhizmat.capture</string><key>CFBundleExecutable</key><string>EK</string><key>CFBundleName</key><string>EK</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleVersion</key><string>1</string><key>CFBundleShortVersionString</key><string>1</string><key>MinimumOSVersion</key><string>26.0</string><key>UILaunchScreen</key><dict/><key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/><key>NSAllowsArbitraryLoads</key><true/></dict><key>UISupportedInterfaceOrientations</key><array><string>UIInterfaceOrientationPortrait</string></array></dict></plist>
P
codesign -s - --force $O 2>/dev/null; echo built
