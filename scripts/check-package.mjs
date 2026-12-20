#!/usr/bin/env node
// Packs the library, installs the tarball into a throwaway consumer project outside the
// repository, and checks what users actually get: every advertised import, the type
// declarations, React staying optional, and the installed cbor-encode command.
//
// Usage: npm run check:package   (builds from source, then packs without re-running
// prepack so the JSON pack report is the only output to parse)
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Finds npm's JavaScript entry point so npm can be run with `node` directly. Running the
 * npm/npx .cmd shims on Windows needs a shell, which joins arguments unquoted and splits
 * paths that contain spaces.
 */
function findNpmCli() {
    const candidates = [];
    if (process.env.npm_execpath?.endsWith('.js')) {
        candidates.push(process.env.npm_execpath);
    }
    const nodeDir = path.dirname(process.execPath);
    candidates.push(
        path.join(nodeDir, 'node_modules', 'npm', 'bin', 'npm-cli.js'),
        path.join(nodeDir, '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js')
    );
    const found = candidates.find((candidate) => fs.existsSync(candidate));
    if (!found) {
        throw new Error(`cannot find npm-cli.js; looked in:\n${candidates.join('\n')}`);
    }
    return found;
}

const npmCli = findNpmCli();

/** Runs `node <args>` without a shell, so every argument reaches it unmodified. */
function node(args, cwd) {
    console.log(`> node ${args.join(' ')}`);
    return execFileSync(process.execPath, args, {
        cwd,
        stdio: ['ignore', 'pipe', 'inherit'],
        encoding: 'utf8',
    });
}

function npm(args, cwd) {
    return node([npmCli, ...args], cwd);
}

function step(name, fn) {
    console.log(`\n=== ${name}`);
    fn();
}

// The space in the name keeps argument quoting honest on every platform.
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'wonderland components check-'));
let failed = false;

try {
    let tarball;
    step('Build and pack', () => {
        npm(['run', 'build'], repo);
        const output = npm(['pack', '--json', '--ignore-scripts', '--pack-destination', work], repo);
        // npm 10 reports an array; newer versions an object keyed by package name.
        const report = JSON.parse(output);
        const info = Array.isArray(report) ? report[0] : Object.values(report)[0];
        tarball = path.join(work, info.filename);
        const files = info.files.map((f) => f.path);
        // Every target in package.json "exports" must exist with exactly this casing,
        // which a case-insensitive file system would not catch at import time.
        const pkg = JSON.parse(fs.readFileSync(path.join(repo, 'package.json'), 'utf8'));
        const targets = Object.values(pkg.exports).flatMap((entry) =>
            typeof entry === 'string' ? [entry] : Object.values(entry)
        );
        for (const target of targets) {
            const normalized = target.replace(/^\.\//, '');
            if (!files.includes(normalized)) {
                throw new Error(`exports target ${target} is not in the packed archive`);
            }
        }
        for (const required of [
            'dist/index.js',
            'dist/index.d.ts',
            'dist/AtomECS/index.js',
            'dist/AtomECS/index.d.ts',
            'dist/ui/index.js',
            'dist/tools/cbor-encode.js',
            'bin/cbor-encode',
        ]) {
            if (!files.includes(required)) {
                throw new Error(`packed archive is missing ${required}`);
            }
        }
    });

    const consumer = path.join(work, 'consumer');
    step('Install into a consumer without React', () => {
        fs.mkdirSync(consumer);
        fs.writeFileSync(
            path.join(consumer, 'package.json'),
            JSON.stringify({name: 'consumer', private: true, type: 'module'}, null, 2)
        );
        npm(
            [
                'install',
                '--no-audit',
                '--no-fund',
                '--legacy-peer-deps',
                tarball,
                '@wonderlandengine/api@^1.4.0',
                'typescript@^5.6.3',
            ],
            consumer
        );
    });

    step('Runtime imports (main and atomECS, React not installed)', () => {
        const script = `
            const main = await import('@sorskoot/wonderland-components');
            if (typeof main.RNG !== 'function') throw new Error('main: RNG missing');
            if (typeof main.TweenRotationAnimation !== 'function') throw new Error('main: TweenRotationAnimation missing');
            const ecs = await import('@sorskoot/wonderland-components/atomECS');
            if (typeof ecs.AtomEntity !== 'function') throw new Error('atomECS: AtomEntity missing');
            new ecs.AtomEntity();
            console.log('runtime imports ok');
        `;
        console.log(node(['--input-type=module', '-e', script], consumer));
    });

    step('Type check a TypeScript consumer', () => {
        fs.writeFileSync(
            path.join(consumer, 'tsconfig.json'),
            JSON.stringify(
                {
                    compilerOptions: {
                        target: 'ES2022',
                        module: 'NodeNext',
                        moduleResolution: 'NodeNext',
                        strict: true,
                        noEmit: true,
                        skipLibCheck: true,
                        experimentalDecorators: true,
                    },
                    include: ['consumer.ts'],
                },
                null,
                2
            )
        );
        fs.writeFileSync(
            path.join(consumer, 'consumer.ts'),
            [
                "import {RNG, ServiceLocator, TimerController} from '@sorskoot/wonderland-components';",
                "import {AtomEntity, AtomComponent, AtomSystem} from '@sorskoot/wonderland-components/atomECS';",
                'const items: string[] = new RNG().setSeed(1).getItems(["a", "b"], 1);',
                'const entity: AtomEntity = new AtomEntity();',
                'export {items, entity, ServiceLocator, TimerController, AtomComponent, AtomSystem};',
                '',
            ].join('\n')
        );
        npm(['exec', '--no', '--', 'tsc', '-p', '.'], consumer);
        console.log('type check ok');
    });

    step('Installed cbor-encode command', () => {
        const input = path.join(work, 'json-in');
        const output = path.join(work, 'cbor-out');
        fs.mkdirSync(input);
        fs.writeFileSync(
            path.join(input, 'level.json'),
            JSON.stringify({name: 'level', items: [1, 2, {nested: true}]})
        );
        npm(['exec', '--no', '--', 'cbor-encode', input, output], consumer);
        if (!fs.existsSync(path.join(output, 'level.bin'))) {
            throw new Error('cbor-encode did not write level.bin');
        }
        console.log('cbor-encode ok');
    });

    step('React entry with React installed', () => {
        npm(['install', '--no-audit', '--no-fund', '--legacy-peer-deps', 'react@^19'], consumer);
        const script = `
            const ui = await import('@sorskoot/wonderland-components/react');
            if (typeof ui.useMemoMaterial !== 'function') throw new Error('react: useMemoMaterial missing');
            console.log('react entry ok');
        `;
        console.log(node(['--input-type=module', '-e', script], consumer));
    });
} catch (error) {
    failed = true;
    console.error(`\nPackage check failed: ${error.message}`);
} finally {
    fs.rmSync(work, {recursive: true, force: true});
}

if (failed) {
    process.exit(1);
}
console.log('\nPackage check passed.');
