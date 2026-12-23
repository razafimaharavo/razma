process.chdir(__dirname);
const { server } = require("./dist/server/http");
server().listen(Number(process.env.PORT || 3000), "127.0.0.1");
