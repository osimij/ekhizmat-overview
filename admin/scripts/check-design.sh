#!/usr/bin/env bash
# Checks the DESIGN.md rules that can be found by matching code.
# Usage: pnpm lint:design   (exit 1 if anything is flagged)
set -u
cd "$(dirname "$0")/../src" || exit 2
fail=0

check() {
  local name="$1" pattern="$2" exclude="${3:-}"
  local hits
  hits=$(grep -rnE "$pattern" . | { if [ -n "$exclude" ]; then grep -vE "$exclude"; else cat; fi; })
  if [ -n "$hits" ]; then
    echo "✗ $name"
    echo "$hits" | sed 's/^/    /'
    fail=1
  else
    echo "✓ $name"
  fi
}

# Typography › cap admin emphasis at Medium
check "No semibold/bold (maximum Medium)" 'font-(semibold|bold|extrabold|black)\b|font-weight:\s*[6-9]00'

# Typography › compact scale only
check "No legacy text sizes or arbitrary type values" 'text-(15|17|28|32)\b|text-\[[0-9.]+px\]|leading-\[[0-9.]+px\]'

# Typography › sentence case (language-code switch is the one exception)
check "No uppercase text" '\buppercase\b' 'layout/AppShell\.tsx:.*text-12 uppercase transition-colors'

# Spacing & layout › lists use RowList
check "List rows only via RowList (no hand-rolled subgrids)" 'grid-cols-subgrid' 'components/RowList\.tsx'

exit $fail
