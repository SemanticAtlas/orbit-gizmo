test:
    npm test

check:
    npm run typecheck
    npm test
    npm run build
    npm run docs

build:
    npm run build

docs:
    npm run docs

# Build and commit the package on the dist branch, tagged orbit-gizmo-dist-v<version> (not pushed)
dist:
    ./scripts/make-dist.sh
