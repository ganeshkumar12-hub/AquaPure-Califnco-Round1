const fs = require('fs');
module.exports = {
  expo: {
    name:"AquaPure",slug:"aquapure",version:"1.0.0",orientation:"portrait",userInterfaceStyle:"automatic",
    android:{package:"com.ganesh.aquapure",versionCode:1, ...(fs.existsSync('./google-services.json')?{googleServicesFile:'./google-services.json'}:{}),permissions:['android.permission.POST_NOTIFICATIONS']},
    plugins:["expo-notifications"],
    extra:{}
  }
};
