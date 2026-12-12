const{processDue}=require('../services/recurringService');
module.exports=()=>{const go=()=>processDue().catch(e=>console.error('recurring',e.message));go();setInterval(go,3600e3)};
