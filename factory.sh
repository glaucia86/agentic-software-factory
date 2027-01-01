#!/usr/bin/env bash
# Use the calling directory for relative project paths, even when the launcher is elsewhere.
set -eu
root="$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
if (( $# > 1 )); then
  printf '%s\n' 'bash factory.sh [project | --demo | --connections | --studio | --team | --version | --help]' >&2
  exit 2
fi
case "${1-}" in
  --version|--help|--connections|--studio|--team) set -- "$1" ;;
  --demo) set -- demo ;;
  '') set -- assistente ;;
  *) set -- assistente "$1" ;;
esac
exec node "$root/motor/fabrica.mjs" "$@"
