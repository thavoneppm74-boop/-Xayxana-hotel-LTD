#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { execSync } from 'node:child_process';
import { stdin as input, stdout as output } from 'node:process';

const rootDir = process.cwd();
const isWin = process.platform === 'win32';
const isMac = process.platform === 'darwin';

const homeIconDir = path.join(os.homedir(), '.xayxana-hotel');
const profilesRootDir = path.join(os.homedir(), '.xayxana-hotel-ltd');
const profilesDir = path.join(profilesRootDir, 'profiles');

const HOTEL_TARGETS = {
  xayxana: {
    key: 'xayxana',
    projectId: 'xayxana-hotel-sonelay-ltd',
    displayName: 'Xayxana Hotel',
    shortcutNames: ['Xayxana Hotel', 'Xayxana Hotel LTD'],
  },
  thavone: {
    key: 'thavone',
    projectId: 'the-grand-thavone-hotels',
    displayName: 'Thavone Grand Hotel',
    shortcutNames: ['Thavone Grand Hotel'],
  },
  xokxay: {
    key: 'xokxay',
    projectId: 'zokxay-hotel-sack-ltd-53523',
    displayName: 'Xokxay Hotel',
    shortcutNames: ['Xokxay Hotel'],
  },
};

function parseCliArgs() {
  const args = process.argv.slice(2);
  let targetKey = 'xayxana';
  let yes = false;
  let full = false;
  let cleanBuild = false;
  let logout = false;
  for (const arg of args) {
    if (arg.startsWith('--target=')) {
      targetKey = arg.slice('--target='.length).trim().toLowerCase();
    } else if (arg === '--yes' || arg === '-y') {
      yes = true;
    } else if (arg === '--full') {
      full = true;
      cleanBuild = true;
      logout = true;
    } else if (arg === '--clean-build') {
      cleanBuild = true;
    } else if (arg === '--logout') {
      logout = true;
    } else if (arg === '--all') {
      targetKey = 'all';
    }
  }
  return { targetKey, yes, full, cleanBuild, logout };
}

function getDesktopDirs() {
  const dirs = new Set();
  if (isWin) {
    try {
      const ps = execSync(
        'powershell -NoProfile -Command "[Environment]::GetFolderPath(\'Desktop\')"',
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
      ).trim();
      if (ps) dirs.add(ps);
    } catch {
      // fallback below
    }
    const oneDriveDesktop = path.join(os.homedir(), 'OneDrive', 'Desktop');
    dirs.add(oneDriveDesktop);
  }
  dirs.add(path.join(os.homedir(), 'Desktop'));
  return [...dirs].filter((d) => d && fs.existsSync(d));
}

function getStartMenuDir() {
  if (!isWin) return '';
  const dir = path.join(
    process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'),
    'Microsoft',
    'Windows',
    'Start Menu',
    'Programs'
  );
  return fs.existsSync(dir) ? dir : '';
}

function removeFileIfExists(filePath, label) {
  if (!fs.existsSync(filePath)) return false;
  try {
    fs.unlinkSync(filePath);
    console.log(`  ✔ ລົບ${label}ແລ້ວ: ${filePath}`);
    return true;
  } catch (err) {
    console.log(`  ⚠ ບໍ່ສາມາດລົບ ${filePath}: ${err?.message || err}`);
    return false;
  }
}

function removeDirIfExists(dirPath, label) {
  if (!fs.existsSync(dirPath)) return false;
  try {
    fs.rmSync(dirPath, { recursive: true, force: true });
    console.log(`  ✔ ລົບ${label}ແລ້ວ: ${dirPath}`);
    return true;
  } catch (err) {
    console.log(`  ⚠ ບໍ່ສາມາດລົບ ${dirPath}: ${err?.message || err}`);
    console.log('    (ກະລຸນາປິດໜ້າຕ່າງແອບ Xayxana Hotel ກ່ອນ ແລ້ວລອງຖອນການຕິດຕັ້ງໃໝ່ອີກຄັ້ງ)');
    return false;
  }
}

function getShortcutCandidates(targets) {
  const names = new Set();
  for (const t of targets) {
    for (const n of t.shortcutNames) {
      names.add(n.replace(/[\\/:*?"<>|]/g, '-'));
    }
  }
  return [...names];
}

function removeShortcuts(targets) {
  console.log('\n▶ 1/4 ກຳລັງລົບໄອຄ້ອນໜ້າຈໍ (Desktop / Start Menu)...');
  const names = getShortcutCandidates(targets);
  let removedCount = 0;

  const searchDirs = [...getDesktopDirs()];
  const startMenuDir = getStartMenuDir();
  if (startMenuDir) searchDirs.push(startMenuDir);

  for (const dir of searchDirs) {
    for (const name of names) {
      const candidates = isWin
        ? [`${name}.lnk`, `${name}.url`]
        : isMac
        ? [`${name}.webloc`, `${name}.app`]
        : [`${name.replace(/\s+/g, '-')}.desktop`, `${name}.desktop`];

      for (const filename of candidates) {
        const fullPath = path.join(dir, filename);
        if (fs.existsSync(fullPath)) {
          try {
            const stat = fs.statSync(fullPath);
            if (stat.isDirectory()) {
              fs.rmSync(fullPath, { recursive: true, force: true });
              console.log(`  ✔ ລົບໄອຄ້ອນແລ້ວ: ${fullPath}`);
              removedCount++;
            } else if (removeFileIfExists(fullPath, 'ໄອຄ້ອນ')) {
              removedCount++;
            }
          } catch (err) {
            console.log(`  ⚠ ບໍ່ສາມາດລົບ ${fullPath}: ${err?.message || err}`);
          }
        }
      }
    }
  }

  if (removedCount === 0) {
    console.log('  • ບໍ່ພົບໄອຄ້ອນເກົ່າເທິງໜ້າຈໍ (ຂ້າມຂັ້ນຕອນນີ້)');
  }
}

function removeAppRuntimeFolder() {
  console.log('\n▶ 2/4 ກຳລັງລົບໂຟລເດີແອບ, ແຄຊ & ໄອຄ້ອນໃນເຄື່ອງ...');
  if (!removeDirIfExists(homeIconDir, 'ໂຟລເດີແອບ & ແຄຊ')) {
    if (!fs.existsSync(homeIconDir)) {
      console.log('  • ບໍ່ພົບໂຟລເດີ ~/.xayxana-hotel (ຂ້າມຂັ້ນຕອນນີ້)');
    }
  }
}

function removeSavedProfiles(targets, removeAllProfiles) {
  console.log('\n▶ 3/4 ກຳລັງກວດສອບໂປຣໄຟລ໌ຕັ້ງຄ່າຖານຂໍ້ມູນທີ່ບັນທຶກໄວ້ໃນເຄື່ອງ...');
  if (removeAllProfiles) {
    if (!removeDirIfExists(profilesRootDir, 'ໂປຣໄຟລ໌ຕັ້ງຄ່າທັງໝົດ')) {
      if (!fs.existsSync(profilesRootDir)) {
        console.log('  • ບໍ່ພົບໂປຣໄຟລ໌ເກົ່າ (ຂ້າມຂັ້ນຕອນນີ້)');
      }
    }
    return;
  }

  let removed = 0;
  for (const t of targets) {
    const profileFile = path.join(profilesDir, `${t.projectId}.json`);
    if (removeFileIfExists(profileFile, `ໂປຣໄຟລ໌ (${t.projectId})`)) {
      removed++;
    }
  }
  if (removed === 0) {
    console.log('  • ບໍ່ພົບໂປຣໄຟລ໌ທີ່ຕ້ອງລົບ (ຂ້າມຂັ້ນຕອນນີ້)');
  }
}

function cleanBuildArtifacts() {
  console.log('\n▶ 4/4 ກຳລັງລ້າງຟາຍ Build ເກົ່າ (dist / dev-dist)...');
  const distRemoved = removeDirIfExists(path.join(rootDir, 'dist'), 'ຟາຍ Build (dist)');
  const devDistRemoved = removeDirIfExists(path.join(rootDir, 'dev-dist'), 'ແຄຊ PWA (dev-dist)');
  if (!distRemoved && !devDistRemoved) {
    console.log('  • ບໍ່ພົບຟາຍ Build ເກົ່າ (ຂ້າມຂັ້ນຕອນນີ້)');
  }
}

function logoutFirebaseCli() {
  console.log('\n▶ ກຳລັງອອກຈາກລະບົບ Firebase CLI (firebase logout)...');
  try {
    execSync('npx firebase-tools logout', { stdio: 'inherit', cwd: rootDir });
    console.log('  ✔ ອອກຈາກລະບົບ Firebase CLI ແລ້ວ (ເວລາຕິດຕັ້ງໃໝ່ຈະໃຫ້ Login ໃໝ່)');
  } catch {
    console.log('  • ບໍ່ໄດ້ເຂົ້າລະບົບ Firebase CLI ຢູ່ກ່ອນແລ້ວ (ຂ້າມຂັ້ນຕອນນີ້)');
  }
}

async function promptYesNo(rl, message, defaultYes = false) {
  const hint = defaultYes ? '[Y/n]' : '[y/N]';
  const answer = (await rl.question(`${message} ${hint}: `)).trim().toLowerCase();
  if (!answer) return defaultYes;
  return answer === 'y' || answer === 'yes' || answer === '1' || answer === 'ok';
}

async function main() {
  const cli = parseCliArgs();
  const isAll = cli.targetKey === 'all';
  const targets = isAll
    ? Object.values(HOTEL_TARGETS)
    : HOTEL_TARGETS[cli.targetKey]
    ? [HOTEL_TARGETS[cli.targetKey]]
    : [HOTEL_TARGETS.xayxana];

  const label = isAll ? 'ທຸກໂຮງແຮມ' : targets.map((t) => t.displayName).join(', ');

  console.log('==============================================================');
  console.log(`  ຖອນການຕິດຕັ້ງ (Uninstall) — ${label}`);
  console.log('==============================================================');
  console.log('  ສິ່ງທີ່ຈະຖືກລົບອອກຈາກເຄື່ອງນີ້:');
  console.log('   • ໄອຄ້ອນເທິງໜ້າຈໍ Desktop ແລະ Start Menu');
  console.log('   • ແຄຊ, ໄອຄ້ອນ ແລະ ໂປຣໄຟລ໌ໜ້າຕ່າງແອບ (~/.xayxana-hotel)');
  console.log('   • (ທາງເລືອກ) ລ້າງຟາຍ Build ເກົ່າ, ໂປຣໄຟລ໌ຕັ້ງຄ່າ & ອອກຈາກ Firebase CLI');
  console.log('');
  console.log('  ✓ ປອດໄພ 100%: ບໍ່ລົບຂໍ້ມູນໂຮງແຮມໃນ Cloud / Firestore / Firebase Project');
  console.log('  ✓ ປອດໄພ 100%: ບໍ່ລົບໂຄດຕົ້ນສະບັບໃນໂຟລເດີນີ້');
  console.log('==============================================================\n');

  let clearProfiles = cli.full;
  let doCleanBuild = cli.cleanBuild;
  let doLogout = cli.logout;

  if (!cli.yes) {
    const rl = readline.createInterface({ input, output });
    try {
      const proceed = await promptYesNo(
        rl,
        '❓ ຕ້ອງການຖອນການຕິດຕັ້ງອອກຈາກເຄື່ອງນີ້ດຽວນີ້ຫຼືບໍ່?',
        false
      );
      if (!proceed) {
        console.log('\nຍົກເລີກການຖອນການຕິດຕັ້ງແລ້ວ — ບໍ່ມີການປ່ຽນແປງໃດໆ.\n');
        return;
      }

      if (!cli.full) {
        clearProfiles = await promptYesNo(
          rl,
          '❓ ຕ້ອງການລົບຄ່າໂປຣໄຟລ໌ຖານຂໍ້ມູນທີ່ບັນທຶກໄວ້ໃນເຄື່ອງນຳຫຼືບໍ່? (ຖ້າຕອບ y ເວລາຕິດຕັ້ງໃໝ່ຈະຕ້ອງຕັ້ງຄ່າໃໝ່)',
          false
        );
      }
      if (!cli.cleanBuild) {
        doCleanBuild = await promptYesNo(
          rl,
          '❓ ຕ້ອງການລ້າງຟາຍ Build ເກົ່າ (dist / dev-dist) ນຳຫຼືບໍ່?',
          true
        );
      }
      if (!cli.logout) {
        doLogout = await promptYesNo(
          rl,
          '❓ ຕ້ອງການອອກຈາກລະບົບ Firebase CLI (Logout) ເພື່ອ Login ບັນຊີໃໝ່ຕອນຕິດຕັ້ງຫຼືບໍ່?',
          false
        );
      }
    } finally {
      rl.close();
    }
  }

  removeShortcuts(targets);
  removeAppRuntimeFolder();
  if (clearProfiles) {
    removeSavedProfiles(targets, isAll);
  } else {
    console.log('\n▶ 3/4 ຮັກສາໂປຣໄຟລ໌ຕັ້ງຄ່າຖານຂໍ້ມູນໄວ້ (ເພື່ອໃຫ້ຕິດຕັ້ງໃໝ່ໄດ້ໄວຂຶ້ນ)');
  }
  if (doCleanBuild) {
    cleanBuildArtifacts();
  } else {
    console.log('\n▶ 4/4 ຂ້າມການລ້າງຟາຍ Build (dist / dev-dist)');
  }
  if (doLogout) {
    logoutFirebaseCli();
  }

  console.log('\n==============================================================');
  console.log('  ຖອນການຕິດຕັ້ງສຳເລັດແລ້ວ!');
  console.log('  • ຂໍ້ມູນທັງໝົດໃນ Cloud / Firestore ຍັງຢູ່ຄົບຖ້ວນ 100%');
  console.log('  • ເມື່ອຕ້ອງການຕິດຕັ້ງໃໝ່ ໃຫ້ດັບເບີ້ນຄລິກ:');
  console.log(
    isWin
      ? '    Install-Xayxana-Hotel.bat'
      : isMac
      ? '    Install-Xayxana-Hotel.command'
      : '    npm run install-deploy'
  );
  console.log('==============================================================\n');
}

main().catch((err) => {
  console.error('\n❌ ເກີດຂໍ້ຜິດພາດລະຫວ່າງການຖອນການຕິດຕັ້ງ:', err?.message || err);
  process.exit(1);
});
