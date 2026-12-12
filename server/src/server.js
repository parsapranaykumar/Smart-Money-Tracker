require("dotenv").config();
const mongoose = require("mongoose"),
  app = require("./app");
mongoose.connect(process.env.MONGODB_URI).then(() => {
  require("./jobs/recurringJob")();
  app.listen(process.env.PORT || 5000, () => console.log("API up"));
});
