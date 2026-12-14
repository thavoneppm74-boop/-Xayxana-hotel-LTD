#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { execSync } from 'node:child_process';

const INSTALL_HASH_SALT = 'xayxana_install_v1:';
const EXPECTED_INSTALL_PASSCODE_HASH =
  '353f051581f0b28e3f7780f77c5f83c210a9d859b9e562572cd543d4b45b2b0b';

function verifyInstallCode(rawCode) {
  const clean = String(rawCode || '').trim();
  if (!clean) return false;
  const actual = crypto
    .createHash('sha256')
    .update(`${INSTALL_HASH_SALT}${clean}`)
    .digest();
  const expected = Buffer.from(EXPECTED_INSTALL_PASSCODE_HASH, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

const rootDir = process.cwd();
const configPath = path.join(rootDir, 'firebase-applet-config.json');
const hotelTypesPath = path.join(rootDir, 'src', 'types', 'hotel.ts');
const rulesPath = path.join(rootDir, 'firestore.rules');
const firebaseJsonPath = path.join(rootDir, 'firebase.json');

function readCurrentConfig() {
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch {
    return {};
  }
}

function saveHotelProfile(projectId, nextConfig, firestoreSection, ownerEmail) {
  try {
    const profilesDir = path.join(os.homedir(), '.xayxana-hotel-ltd', 'profiles');
    fs.mkdirSync(profilesDir, { recursive: true });
    const profilePath = path.join(profilesDir, `${projectId}.json`);
    fs.writeFileSync(
      profilePath,
      JSON.stringify(
        {
          projectId,
          firebaseAppletConfig: nextConfig,
          firestore: firestoreSection,
          ownerEmail,
          savedAt: new Date().toISOString(),
        },
        null,
        2
      ) + '\n',
      'utf8'
    );
    console.log(`✔ ບັນທຶກໂປຣໄຟລ໌ສຳຮອງໄວ້ໃນເຄື່ອງແລ້ວ: ${profilePath}`);
  } catch {
    // ignore backup errors
  }
}

async function main() {
  const rl = readline.createInterface({ input, output });
  const forcedProjectId = (process.env.SETUP_DEFAULT_PROJECT_ID || '').trim();
  const skipBuildPrompt = process.env.SETUP_SKIP_BUILD === '1';

  try {
    const presetKey = (process.env.SETUP_INSTALL_KEY || process.env.XAYXANA_INSTALL_KEY || '').trim();
    if (!verifyInstallCode(presetKey)) {
      console.log('\n🔒 ລະບົບປ້ອງກັນການຕິດຕັ້ງໃໝ່ — ຕ້ອງການລະຫັດອະນຸຍາດຈາກຜູ້ສ້າງແອບ');
      let authorized = false;
      for (let attempt = 1; attempt <= 3; attempt++) {
        const keyAns = (
          await rl.question(`🔑 ປ້ອນລະຫັດອະນຸຍາດຕິດຕັ້ງແອບ (ຄັ້ງທີ ${attempt}/3): `)
        ).trim();
        if (verifyInstallCode(keyAns)) {
          authorized = true;
          console.log('✔ ຢືນຢັນລະຫັດອະນຸຍາດສຳເລັດ!\n');
          break;
        }
        console.log('❌ ລະຫັດບໍ່ຖືກຕ້ອງ!');
      }
      if (!authorized) {
        console.error('ຍົກເລີກການຕິດຕັ້ງເນື່ອງຈາກລະຫັດອະນຸຍາດບໍ່ຖືກຕ້ອງ.');
        process.exit(1);
      }
    }

    const current = readCurrentConfig();
    const sameProjectAsCurrent =
      !forcedProjectId || (current.projectId || '').trim() === forcedProjectId;
    console.log('\n==============================================================');
    console.log('  ຕົວຕິດຕັ້ງ & ເຊື່ອມຕໍ່ຖານຂໍ້ມູນໃໝ່ — Xayxana Hotel LTD');
    console.log('==============================================================');
    console.log('ໃຫ້ກະກຽມຂໍ້ມູນຈາກ Firebase Console -> Project Settings -> Your apps (Web):\n');

    const ask = async (label, defaultVal = '', required = true) => {
      const suffix = defaultVal ? ` [ຄ່າເດີມ: ${defaultVal}]` : '';
      while (true) {
        const ans = (await rl.question(`${label}${suffix}: `)).trim();
        const finalVal = ans || defaultVal;
        if (!required || finalVal) return finalVal;
        console.log('  * ກະລຸນາປ້ອນຂໍ້ມູນນີ້ກ່ອນ (ຫ້າມວ່າງ)');
      }
    };

    const projectId = await ask(
      '1. Project ID (ເຊັ່ນ: my-hotel-2026)',
      forcedProjectId || current.projectId || ''
    );
    const apiKey = await ask(
      '2. Web API Key (apiKey)',
      sameProjectAsCurrent ? current.apiKey || '' : ''
    );
    const appId = await ask(
      '3. App ID (appId)',
      sameProjectAsCurrent ? current.appId || '' : ''
    );
    const messagingSenderId = await ask(
      '4. Messaging Sender ID (messagingSenderId)',
      sameProjectAsCurrent ? current.messagingSenderId || '' : ''
    );
    const authDomain = await ask(
      '5. Auth Domain (authDomain)',
      `${projectId}.firebaseapp.com`
    );
    const storageBucket = await ask(
      '6. Storage Bucket (storageBucket)',
      `${projectId}.firebasestorage.app`
    );
    const firestoreDatabaseId = await ask(
      '7. Firestore Database ID (ຖ້າໃຊ້ຖານຫຼັກໃຫ້ໃສ່ (default))',
      '(default)'
    );
    const ownerEmail = await ask(
      '8. ອີເມວເຈົ້າຂອງຫຼັກ / Owner Gmail',
      'xayxanahotel@gmail.com'
    );

    console.log('\n--------------------------------------------------------------');
    console.log('ສະຫຼຸບຂໍ້ມູນທີ່ຈະຕິດຕັ້ງ:');
    console.log(`  - Project ID          : ${projectId}`);
    console.log(`  - Database ID         : ${firestoreDatabaseId}`);
    console.log(`  - Auth Domain         : ${authDomain}`);
    console.log(`  - Owner Gmail         : ${ownerEmail}`);
    console.log('--------------------------------------------------------------');

    const confirm = (await rl.question('ຢືນຢັນຕິດຕັ້ງ ແລະ ອັບເດດຄ່າຕັ້ງຄ່າ? (y/n) [y]: ')).trim().toLowerCase();
    if (confirm && confirm !== 'y' && confirm !== 'yes') {
      console.log('ຍົກເລີກການຕິດຕັ້ງແລ້ວ.');
      process.exit(1);
    }

    const nextConfig = {
      projectId,
      appId,
      apiKey,
      authDomain,
      firestoreDatabaseId,
      storageBucket,
      messagingSenderId,
      measurementId: '',
      oAuthClientId: '',
      recaptchaSiteKey: '',
    };

    fs.writeFileSync(configPath, JSON.stringify(nextConfig, null, 2) + '\n', 'utf8');
    console.log('✔ ບັນທຶກ firebase-applet-config.json ສຳເລັດ');

    let savedFirestoreSection = { rules: 'firestore.rules' };
    if (fs.existsSync(firebaseJsonPath)) {
      const fbJson = JSON.parse(fs.readFileSync(firebaseJsonPath, 'utf8'));
      fbJson.firestore = fbJson.firestore || {};
      fbJson.firestore.rules = 'firestore.rules';
      if (firestoreDatabaseId && firestoreDatabaseId !== '(default)') {
        fbJson.firestore.database = firestoreDatabaseId;
      } else {
        delete fbJson.firestore.database;
      }
      savedFirestoreSection = { ...fbJson.firestore };
      fs.writeFileSync(firebaseJsonPath, JSON.stringify(fbJson, null, 2) + '\n', 'utf8');
      console.log('✔ ອັບເດດ firebase.json ສຳເລັດ');
    }

    const cleanEmail = ownerEmail.trim().toLowerCase();
    if (cleanEmail && fs.existsSync(hotelTypesPath)) {
      const typesContent = fs.readFileSync(hotelTypesPath, 'utf8');
      const updatedTypes = typesContent.replace(
        /export const BOOTSTRAPPED_ADMIN_EMAIL = '[^']*';/,
        `export const BOOTSTRAPPED_ADMIN_EMAIL = '${cleanEmail.replace(/'/g, '')}';`
      );
      fs.writeFileSync(hotelTypesPath, updatedTypes, 'utf8');
      console.log('✔ ອັບເດດອີເມວ Owner ໃນ src/types/hotel.ts ສຳເລັດ');
    }

    if (cleanEmail && fs.existsSync(rulesPath)) {
      const rulesContent = fs.readFileSync(rulesPath, 'utf8');
      const updatedRules = rulesContent.replace(
        /request\.auth\.token\.email(?:\.lower\(\))? == '[^']*'/,
        `request.auth.token.email.lower() == '${cleanEmail.replace(/'/g, '')}'`
      );
      fs.writeFileSync(rulesPath, updatedRules, 'utf8');
      console.log('✔ ອັບເດດອີເມວ Owner ໃນ firestore.rules ສຳເລັດ');
    }

    saveHotelProfile(projectId, nextConfig, savedFirestoreSection, cleanEmail || 'xayxanahotel@gmail.com');

    if (!skipBuildPrompt) {
      const runBuild = (await rl.question('\nຕ້ອງການ Build ແອບ (npm run build) ດຽວນີ້ເລີຍບໍ? (y/n) [y]: '))
        .trim()
        .toLowerCase();
      if (!runBuild || runBuild === 'y' || runBuild === 'yes') {
        console.log('ກຳລັງ Build ແອບ...');
        execSync('npm run build', { stdio: 'inherit', cwd: rootDir });
        console.log('✔ Build ສຳເລັດ (ຟາຍພ້ອມໃຊ້ຢູ່ໃນໂຟລເດີ dist/)');
      }

      console.log('\nຂັ້ນຕອນສຸດທ້າຍເພື່ອເປີດ Publish ເທິງ Firebase ໃໝ່:');
      console.log('  1. ເຂົ້າ Firebase Console -> Authentication -> Sign-in method -> ເປີດໃຊ້ Google');
      console.log(`  2. ລັນຄຳສັ່ງ: npx firebase-tools login`);
      console.log(`  3. ລັນຄຳສັ່ງ: npx firebase-tools use ${projectId}`);
      console.log(`  4. ລັນຄຳສັ່ງ: npx firebase-tools deploy`);
      console.log('\nຫຼັງຈາກນັ້ນທ່ານຈະໄດ້ລິ້ງ https://' + projectId + '.web.app ເປີດໃຊ້ງານທັນທີ!\n');
    }
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error('ເກີດຂໍ້ຜິດພາດ:', err);
  process.exit(1);
});
