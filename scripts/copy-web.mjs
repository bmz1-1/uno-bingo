import { mkdir, copyFile } from "node:fs/promises";
await mkdir("www",{recursive:true});
for (const file of ["index.html","styles.css","game.js"]) await copyFile(file,"www/"+file);
console.log("Web game copied to www/");