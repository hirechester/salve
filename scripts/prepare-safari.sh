#!/bin/bash
# Use Apple's own tooling to create a macOS host app from the shared extension.
set -euo pipefail

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo 'Creating the Safari app requires macOS and the full Xcode installation.' >&2
  echo 'For everyday use, set Salve as the Homepage in Safari > Settings > General.' >&2
  exit 1
fi

script_dir="$(cd -- "$(dirname "$0")" && pwd)"
if [[ -f "$script_dir/extension/manifest.json" ]]; then
  salve_root="$script_dir"
elif [[ -f "$script_dir/../extension/manifest.json" ]]; then
  salve_root="$(cd -- "$script_dir/.." && pwd)"
else
  echo 'Keep this script beside the extension folder from the Safari source kit.' >&2
  exit 1
fi

if xcrun --find safari-web-extension-packager >/dev/null 2>&1; then
  packager='safari-web-extension-packager'
elif xcrun --find safari-web-extension-converter >/dev/null 2>&1; then
  packager='safari-web-extension-converter'
else
  echo 'Install the full Xcode app and select it as your active developer directory.' >&2
  echo 'The Command Line Tools alone do not include the Safari extension packager.' >&2
  exit 1
fi

project_location="${1:-"$salve_root/build/safari"}"
if [[ -e "$project_location" ]]; then
  echo "An output folder already exists: $project_location" >&2
  echo 'Open the existing Xcode project, or provide a new output path as the first argument.' >&2
  exit 1
fi

mkdir -p "$(dirname "$project_location")"
xcrun "$packager" "$salve_root/extension" \
  --project-location "$project_location" \
  --app-name 'Salve New Tab' \
  --bundle-identifier 'com.hirechester.salve' \
  --macos-only --swift --no-open

echo "Open the generated Xcode project in: $project_location"
echo 'Follow the Safari guide for signing, running, and choosing Salve for new tabs.'
