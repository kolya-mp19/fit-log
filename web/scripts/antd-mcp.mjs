import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const cliPath = require.resolve('@ant-design/cli');
const { version } = require('antd/package.json');

// Keep MCP documentation aligned with the installed UI library after upgrades.
process.argv = [process.execPath, cliPath, 'mcp', '--version', version];
await import(pathToFileURL(cliPath).href);
