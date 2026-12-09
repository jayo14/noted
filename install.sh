#!/usr/bin/env bash
set -euo pipefail

REPO="jayo14/noted"
APP_NAME="noted"
INSTALL_DIR="${HOME}/.local/bin"
SHARE_DIR="${HOME}/.local/share"
APP_EXTRACT_DIR="${SHARE_DIR}/noted-app"
DESKTOP_FILE="${SHARE_DIR}/applications/noted.desktop"
AUTOSTART_DIR="${XDG_CONFIG_HOME:-${HOME}/.config}/autostart"
AUTOSTART_FILE="${AUTOSTART_DIR}/noted.desktop"
ICON_DIR="${SHARE_DIR}/icons/hicolor/128x128/apps"
ICON_FILE="${ICON_DIR}/noted.png"
VERSION="${NOTED_VERSION:-latest}"

while [[ $# -gt 0 ]]; do
  case "$1" in
    -v|--version)
      VERSION="$2"
      shift 2
      ;;
    *)
      echo "Unknown option: $1"
      exit 1
      ;;
  esac
done

ARCH="$(uname -m)"
if [[ "${ARCH}" != "x86_64" && "${ARCH}" != "amd64" ]]; then
  echo "Error: Unsupported architecture '${ARCH}'. Currently only x86_64/amd64 Linux packages (.deb/.AppImage) are published."
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "Error: curl is required to install ${APP_NAME}."
  exit 1
fi

echo "==> Fetching ${APP_NAME} release info (${VERSION})..."
if [[ "${VERSION}" == "latest" ]]; then
  API_URL="https://api.github.com/repos/${REPO}/releases/latest"
else
  API_URL="https://api.github.com/repos/${REPO}/releases/tags/${VERSION}"
fi

RELEASE_JSON="$(curl -fsSL "${API_URL}")" || {
  echo "Error: Could not fetch release info for '${VERSION}' from GitHub."
  echo "  Verify the version tag exists: https://github.com/${REPO}/releases"
  exit 1
}

echo "==> Architecture: ${ARCH} | Version: ${VERSION}"

# resolve_asset_url <kind>  —  prints the browser_download_url for the first
# release asset matching the given Linux package kind (deb or appimage).
resolve_asset_url() {
  local kind="$1"
  case "${kind}" in
    deb)
      printf '%s' "${RELEASE_JSON}" \
        | grep -oE 'https://[^"]+_amd64\.deb' \
        | head -n 1 || true
      ;;
    appimage)
      printf '%s' "${RELEASE_JSON}" \
        | grep -oE 'https://[^"]+\.AppImage' \
        | head -n 1 || true
      ;;
    *)
      return 1 ;;
  esac
}

# list_release_assets  —  prints every browser_download_url in the release.
list_release_assets() {
  printf '%s
' "${RELEASE_JSON}" \
    | grep -oE '"browser_download_url": *"https://[^"]+"' \
    | grep -oE 'https://[^"]+' \
    | sed 's/^/  - /' || true
}
DEB_URL="$(resolve_asset_url "deb")"
APPIMAGE_URL="$(resolve_asset_url "appimage")"

if [[ -z "${DEB_URL}" && -z "${APPIMAGE_URL}" ]]; then
  echo "Error: No installable Linux asset (.deb or .AppImage) found in release '${VERSION}'."
  echo "Published assets:"
  list_release_assets
  exit 1
fi

mkdir -p "${INSTALL_DIR}" "${SHARE_DIR}/applications" "${AUTOSTART_DIR}" "${ICON_DIR}"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "${TMP_DIR}"' EXIT

EXEC_PATH=""



install_deb() {
  local deb_url="$1"
  local deb_tmp="${TMP_DIR}/noted_amd64.deb"
  echo "==> Downloading ${deb_url}..."
  curl -fL --progress-bar "${deb_url}" -o "${deb_tmp}"

  if [[ ! -s "${deb_tmp}" ]]; then
    echo "Error: Downloaded .deb package is empty."
    exit 1
  fi
  if [[ "$(head -c 8 "${deb_tmp}")" != "!<arch>" ]]; then
    echo "Error: Downloaded file is not a valid Debian archive (.deb)."
    exit 1
  fi

  local can_pkg=false
  if [[ "${EUID:-$(id -u)}" -eq 0 ]] || command -v sudo >/dev/null 2>&1; then
    if command -v dpkg >/dev/null 2>&1; then
      can_pkg=true
    fi
  fi

  if [[ "${can_pkg}" == "true" ]]; then
    echo "==> Installing .deb package (system-wide via dpkg)..."
    if [[ "${EUID:-$(id -u)}" -eq 0 ]]; then
      dpkg -i "${deb_tmp}"
    else
      sudo dpkg -i "${deb_tmp}"
    fi
    if [[ "${EUID:-$(id -u)}" -eq 0 ]]; then
      apt-get install -f -y >/dev/null 2>&1 || true
    else
      sudo apt-get install -f -y >/dev/null 2>&1 || true
    fi
    EXEC_PATH="/usr/bin/${APP_NAME}"
  else
    echo "==> No root/sudo access; extracting .deb to ${INSTALL_DIR}..."
    if ! command -v ar >/dev/null 2>&1 || ! command -v tar >/dev/null 2>&1; then
      echo "Error: Cannot install .deb without root/sudo and 'ar'/'tar' are unavailable."
      echo "  Install manually: sudo dpkg -i ${deb_tmp}"
      exit 1
    fi
    (
      cd "${TMP_DIR}"
      ar x "${deb_tmp}"
      data_tar="$(ls data.tar.* 2>/dev/null | head -n 1)"
      if [[ -z "${data_tar}" ]]; then
        echo "Error: Failed to extract data archive from .deb package."
        exit 1
      fi
      tar -xf "${data_tar}"
    )
    mv "${TMP_DIR}/usr/bin/${APP_NAME}" "${INSTALL_DIR}/${APP_NAME}"
    chmod +x "${INSTALL_DIR}/${APP_NAME}"
    if [[ -f "${TMP_DIR}/usr/share/icons/hicolor/128x128/apps/${APP_NAME}.png" ]]; then
      cp "${TMP_DIR}/usr/share/icons/hicolor/128x128/apps/${APP_NAME}.png" "${ICON_FILE}"
    fi
    EXEC_PATH="${INSTALL_DIR}/${APP_NAME}"
  fi
}

install_appimage() {
  local appimage_url="$1"
  local appimage_tmp="${TMP_DIR}/noted.AppImage"
  echo "==> Downloading ${appimage_url}..."
  curl -fL --progress-bar "${appimage_url}" -o "${appimage_tmp}"
  chmod +x "${appimage_tmp}"

  if [[ ! -s "${appimage_tmp}" ]]; then
    echo "Error: Downloaded AppImage is empty."
    exit 1
  fi
  if [[ "$(head -c 4 "${appimage_tmp}")" != $'\x7fELF' ]]; then
    echo "Error: Downloaded file is not a valid AppImage (ELF executable)."
    exit 1
  fi

  local has_fuse2=false
  if command -v ldconfig >/dev/null 2>&1 && ldconfig -p 2>/dev/null | grep -q "libfuse\.so\.2"; then
    has_fuse2=true
  elif [[ -f /usr/lib/libfuse.so.2 || -f /usr/lib/x86_64-linux-gnu/libfuse.so.2 || -f /lib/x86_64-linux-gnu/libfuse.so.2 ]]; then
    has_fuse2=true
  fi

  rm -f "${INSTALL_DIR}/${APP_NAME}"
  rm -rf "${APP_EXTRACT_DIR}"

  if [[ "${has_fuse2}" == "true" ]]; then
    mv "${appimage_tmp}" "${INSTALL_DIR}/${APP_NAME}"
    chmod +x "${INSTALL_DIR}/${APP_NAME}"
    EXEC_PATH="${INSTALL_DIR}/${APP_NAME}"
  else
    echo "==> libfuse2 not detected; extracting AppImage for native execution..."
    (
      cd "${TMP_DIR}"
      "${appimage_tmp}" --appimage-extract >/dev/null
    )
    mv "${TMP_DIR}/squashfs-root" "${APP_EXTRACT_DIR}"
    ln -sf "${APP_EXTRACT_DIR}/AppRun" "${INSTALL_DIR}/${APP_NAME}"
    EXEC_PATH="${INSTALL_DIR}/${APP_NAME}"
  fi
}

fetch_icon() {
  echo "==> Fetching application icon..."
  curl -fsSL "https://raw.githubusercontent.com/${REPO}/main/src-tauri/icons/128x128.png" -o "${ICON_FILE}" || true
}

create_desktop_entry() {
  local exec_path="$1"
  echo "==> Installing desktop entry and icon..."
  fetch_icon

  cat > "${DESKTOP_FILE}" <<EOF
[Desktop Entry]
Name=Noted
Comment=A fast, elegant, offline-first notes & clipboard application
Exec=${exec_path} %U
Icon=${ICON_FILE}
Terminal=false
Type=Application
Categories=Office;Utility;TextEditor;
StartupWMClass=noted
EOF

  cat > "${AUTOSTART_FILE}" <<EOF
[Desktop Entry]
Name=Noted
Comment=A fast, elegant, offline-first notes & clipboard application
Exec=${exec_path}
Icon=${ICON_FILE}
Terminal=false
Type=Application
Categories=Office;Utility;TextEditor;
StartupNotify=false
StartupWMClass=noted
X-GNOME-Autostart-enabled=true
EOF

  if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "${SHARE_DIR}/applications" >/dev/null 2>&1 || true
  fi
}

if [[ -n "${DEB_URL}" ]]; then
  install_deb "${DEB_URL}"
else
  install_appimage "${APPIMAGE_URL}"
fi

create_desktop_entry "${EXEC_PATH}"

echo ""
echo "Noted installed successfully!"
if [[ -n "${EXEC_PATH}" ]]; then
  echo "Binary: ${EXEC_PATH}"
else
  echo "Binary: ${INSTALL_DIR}/${APP_NAME}"
fi
if [[ ":${PATH}:" != *":${INSTALL_DIR}:"* ]]; then
  echo "Note: Add '${INSTALL_DIR}' to your PATH if 'noted' is not found:"
  echo "  echo 'export PATH=\"\$HOME/.local/bin:\$PATH\"' >> ~/.bashrc && source ~/.bashrc"
fi
echo "Run 'noted' from your terminal or launch 'Noted' from your application menu."
