#!/usr/bin/env sh
# Builds the package and commits it, with dist/, on the `dist` branch, tagged
# `orbit-gizmo-dist-v<version>`. Consumers depend on it without building it at install:
#   "@semanticatlas/orbit-gizmo": "github:SemanticAtlas/orbit-gizmo#orbit-gizmo-dist-v<version>"
# Nothing is pushed: push the branch and the tag yourself.
set -eu
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "commit or stash your changes first" >&2; exit 1; }
version=$(node -p "require('./package.json').version")
tag="orbit-gizmo-dist-v$version"
if git rev-parse -q --verify "refs/tags/$tag" >/dev/null; then echo "tag $tag already exists" >&2; exit 1; fi
source_sha=$(git rev-parse HEAD)

npm ci --silent
# A build does not remove files of a previous one: start from an empty dist/.
rm -rf dist
npm run build --silent

stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cp -r dist style.css LICENSE CHANGELOG.md "$stage/"
mkdir -p "$stage/docs" && cp docs/API.md "$stage/docs/"
node -e '
const p = require("./package.json");
delete p.devDependencies; delete p.scripts;
p.files = ["dist", "style.css", "docs", "LICENSE", "CHANGELOG.md"];
p.gitHead = process.argv[1];
require("fs").writeFileSync(process.argv[2] + "/package.json", JSON.stringify(p, null, "\t") + "\n");
' "$source_sha" "$stage"
cat > "$stage/README.md" <<README
# @semanticatlas/orbit-gizmo $version (distribution)

Built package of [orbit-gizmo](https://github.com/SemanticAtlas/orbit-gizmo) at commit \`$source_sha\`. See docs/API.md and the source repository.

\`\`\`json
"@semanticatlas/orbit-gizmo": "github:SemanticAtlas/orbit-gizmo#$tag"
\`\`\`
README

index=$(mktemp -u) # must not exist yet: git creates the index
GIT_INDEX_FILE="$index" git --work-tree="$stage" add -A
tree=$(GIT_INDEX_FILE="$index" git write-tree)
rm -f "$index"
parent=""
if git rev-parse -q --verify refs/heads/dist >/dev/null; then parent="-p $(git rev-parse refs/heads/dist)"; fi
# shellcheck disable=SC2086
commit=$(git commit-tree "$tree" $parent -m "dist: @semanticatlas/orbit-gizmo $version

Built from $source_sha.

Assisted-by: AI")
git update-ref refs/heads/dist "$commit"
git tag -a "$tag" "$commit" -m "@semanticatlas/orbit-gizmo $version (distribution, built from $source_sha)"
echo "dist commit $commit, tag $tag"
