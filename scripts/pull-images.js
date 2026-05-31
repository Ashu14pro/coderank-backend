const { spawn } = require("child_process");
const { languages } = require("../src/modules/language/language.config");

function pull(image) {
  return new Promise((resolve, reject) => {
    console.log(`Pulling ${image}...`);
    const child = spawn("docker", ["pull", image], {
      stdio: "inherit",
      windowsHide: true,
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`docker pull ${image} exited with code ${code}`));
    });
  });
}

async function main() {
  const images = [...new Set(Object.values(languages).map((language) => language.image))];

  for (const image of images) {
    await pull(image);
  }

  console.log("All CodeRank language images are ready.");
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
