import { loadGLTF } from "./loader.js";
const THREE = window.MINDAR.IMAGE.THREE;

document.addEventListener("DOMContentLoaded", () => {
  let mixers = [];
  let experienceStarted = false;
  let touchStartY = 0;
  let touchEndY = 0;
  let models = [];

  const start = async () => {
    if (experienceStarted) {
      return;
    }

    experienceStarted = true;

    const mindarThree = new window.MINDAR.IMAGE.MindARThree({
      container: document.body,
      imageTargetSrc: "https://cdn.glitch.global/c489504b-bbab-4272-8eed-16ae205fefd8/targets.mind?v=1721928505742",
      uiScanning: "#scanning",
      uiLoading: "no",
    });

    const { renderer, cssRenderer, scene, cssScene, camera } = mindarThree;

    // Add lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 3);
    scene.add(ambientLight);
    const pointLight = new THREE.PointLight(0xffffff, 2.5);
    pointLight.castShadow = false;
    pointLight.position.set(0, 10, 10);
    scene.add(pointLight);

    const startButton = document.getElementById("startButton");
    startButton.style.display = "none";

    // Load a single model
    const modelUrl = "https://cdn.glitch.global/c489504b-bbab-4272-8eed-16ae205fefd8/wine_V15_anim.glb?v=1722436510965";
    const model = await loadGLTF(modelUrl);

    // Modify materials to make the glass look realistic
    model.scene.traverse((node) => {
      if (node.isMesh && node.material.name === "Winglass_auv") {
        node.material = new THREE.MeshPhysicalMaterial({
          color: 0xd5d5d5,
          metalness: 1,
          roughness: 0,
          transmission: 0,
          thickness: 0.1,
          envMapIntensity: 1.0,
          clearcoat: 1.0,
          clearcoatRoughness: 0.1,
          reflectivity: 1.0,
          ior: 1.5,
          side: THREE.DoubleSide,
        });
      }
    });

    // Add anchor and model
    const anchor = mindarThree.addAnchor(0);
    anchor.group.add(model.scene);

    // Set scale and position for the model
    model.scene.scale.set(0.2, 0.2, 0.2);
    model.scene.position.set(0.3, 0, 0);
    model.scene.rotation.set(45, 0, 0);

    anchor.onTargetFound = () => {
      const mixer = new THREE.AnimationMixer(model.scene);
      mixers.push(mixer);
      const action = mixer.clipAction(model.animations[0]);
      action.play();
      action.setLoop(THREE.LoopRepeat);
      action.clampWhenFinished = false;

      document.getElementById("button1").style.display = "block";
      document.getElementById("button2").style.display = "block";
    };

    anchor.onTargetLost = () => {
      if (mixers[0]) mixers[0].stopAllAction();

      document.getElementById("button1").style.display = "none";
      document.getElementById("button2").style.display = "none";
    };

    await mindarThree.start();
    document.getElementById("loadingText").style.display = "none";

    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const delta = clock.getDelta();
      mixers.forEach((mixer) => {
        if (mixer) mixer.update(delta);
      });
      renderer.render(scene, camera);
      cssRenderer.render(cssScene, camera);
    });
  };

  const startButton = document.getElementById("startButton");
  startButton.addEventListener("click", () => {
    document.getElementById("backgroundAudio").play();
    start();
    startButton.style.display = "none";
  });

  document.addEventListener("touchstart", (event) => {
    touchStartY = event.touches[0].clientY;
  });

  document.addEventListener("touchmove", (event) => {
    touchEndY = event.touches[0].clientY;
    const deltaY = touchEndY - touchStartY;
    if (models.length > 0) {
      models[0].scene.rotation.y -= deltaY * 0.03;
    }
    touchStartY = touchEndY;
  });
});
