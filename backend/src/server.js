require('module-alias/register');
const { app } = require('@src/app.js');
const { env } = require('@src/config');

const PORT = env.PORT;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
