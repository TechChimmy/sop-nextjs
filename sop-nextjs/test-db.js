const { Client } = require('pg');

const passwordsToTry = ['postgrespassword', 'your_password', 'postgres', 'password', ''];
let current = 0;

function tryNext() {
  if (current >= passwordsToTry.length) {
    console.log('All passwords failed');
    return;
  }
  const password = passwordsToTry[current++];
  const client = new Client({
    host: 'localhost',
    port: 5433,
    user: 'postgres',
    password: password,
    database: 'sop_platform'
  });

  client.connect()
    .then(() => {
      console.log(`Connected successfully with password: "${password}"`);
      client.end();
    })
    .catch(err => {
      console.log(`Failed with password: "${password}"`);
      client.end().then(tryNext).catch(tryNext);
    });
}

tryNext();
