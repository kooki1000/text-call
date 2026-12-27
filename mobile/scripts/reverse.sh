#!/bin/sh
# Lets an Android emulator reach the server at localhost:3000, as an iPhone simulator does.
# Signing in over plain HTTP only works from this computer, so the address matters.
adb=$(command -v adb || echo "${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools/adb")
exec "$adb" reverse tcp:3000 tcp:3000
