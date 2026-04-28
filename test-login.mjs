import fetch from 'node-fetch';

const PORT = 3000;

async function testLogin() {
  console.log('🔐 ログイン API テスト\n');
  console.log('='.repeat(60));

  // Test 1: 従業員ログイン
  console.log('\n📱 Test 1: 従業員ログイン (0001 / 0000)');
  try {
    const res = await fetch(`http://localhost:${PORT}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employeeNo: '0001', pin: '0000' }),
    });

    const data = await res.json();
    console.log(`Status: ${res.status}`);
    console.log(`Response:`, data);
    console.log(`Cookies:`, res.headers.get('set-cookie'));

    if (res.ok) {
      console.log('✅ ログイン成功');
    } else {
      console.log('❌ ログイン失敗');
    }
  } catch (e) {
    console.log(`❌ エラー: ${e.message}`);
  }

  // Test 2: 間違ったPIN
  console.log('\n📱 Test 2: 間違ったPIN (0001 / 1111)');
  try {
    const res = await fetch(`http://localhost:${PORT}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employeeNo: '0001', pin: '1111' }),
    });

    const data = await res.json();
    console.log(`Status: ${res.status}`);
    console.log(`Response:`, data);

    if (!res.ok) {
      console.log('✅ 正しくエラーを返した');
    }
  } catch (e) {
    console.log(`❌ エラー: ${e.message}`);
  }

  // Test 3: 他のユーザー
  console.log('\n📱 Test 3: テストユーザー (E999)');
  try {
    const res = await fetch(`http://localhost:${PORT}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employeeNo: 'E999', pin: '0000' }),
    });

    const data = await res.json();
    console.log(`Status: ${res.status}`);
    console.log(`Response:`, data);
  } catch (e) {
    console.log(`❌ エラー: ${e.message}`);
  }
}

testLogin();
