import { loadGLTF } from "./loader.js";
const THREE = window.MINDAR.IMAGE.THREE;

document.addEventListener("DOMContentLoaded", () => {
  let mixers = [];
  let experienceStarted = false;
  let touchStartY = 0;
  let touchEndY = 0;
  let models = []; // Definir la variable models

  const start = async () => {
    if (experienceStarted) {
      return;
    }

    experienceStarted = true;

    const mindarThree = new window.MINDAR.IMAGE.MindARThree({
      container: document.body,
      imageTargetSrc:
        "https://cdn.glitch.global/c489504b-bbab-4272-8eed-16ae205fefd8/targets.mind?v=1721928505742",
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
    const modelUrl = "https://cdn.glitch.global/c489504b-bbab-4272-8eed-16ae205fefd8/wine_V18_anim.glb?v=1722443347386";

    const model = await loadGLTF(modelUrl);
    models.push(model);

   // Modify materials to make the glass look realistic
model.scene.traverse((node) => {
  if (node.isMesh && node.material.name === "Winglass_auv") {
    node.material = new THREE.MeshPhysicalMaterial({
      color: 0x008000,              // Color base del material
      metalness: 0,                 // Nivel de metalización, 0 para no metálico
      roughness: 0,                 // Nivel de rugosidad, 0 para completamente suave
      transmission: 1.0,            // Nivel de transmisión, 1.0 para completamente transparente
      thickness: 0.5,               // Grosor aparente del material
      envMapIntensity: 1.0,         // Intensidad del mapa ambiental
      clearcoat: 1.0,               // Nivel de revestimiento claro
      clearcoatRoughness: 0.1,      // Rugosidad del revestimiento claro
      reflectivity: 1.0,            // Nivel de reflectividad
      ior: 1.5,                     // Índice de refracción
      opacity: 1,                // Opacidad del material

    });
    // Asegurar que el culling esté desactivado
    node.material.side = THREE.DoubleSide;
  }
});


    // Add anchor and model
    const anchor = mindarThree.addAnchor(0);
    anchor.group.add(model.scene);
    
    // Establecer la escala y posición para el modelo
    model.scene.scale.set(0.1, 0.1, 0.1);
    model.scene.position.set(0.3, 0, 0);
    model.scene.rotation.set(45, 0, 0);

    anchor.onTargetFound = () => {
      const mixer = new THREE.AnimationMixer(model.scene);
      mixers.push(mixer);
      const action = mixer.clipAction(model.animations[0]);
      action.play();
      action.setLoop(THREE.LoopRepeat); // Cambiado para que el bucle sea infinito
      action.clampWhenFinished = false; // Asegurarse de que no se detenga

      // Mostrar los botones cuando se encuentra el objetivo
      document.getElementById("button1").style.display = "block";
      document.getElementById("button2").style.display = "block";
    };

    anchor.onTargetLost = () => {
      if (mixers[0]) mixers[0].stopAllAction();

      // Ocultar los botones cuando se pierde el objetivo
      document.getElementById("button1").style.display = "none";
      document.getElementById("button2").style.display = "none";
    };

    await mindarThree.start();

    // Ocultar el texto de carga una vez que se ha iniciado la experiencia
    document.getElementById("loadingText").style.display = "none";

    // Animation loop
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
    startButton.style.display = "none"; // Ocultar el botón al hacer clic
  });

  // Detectar eventos táctiles para rotar modelos
  document.addEventListener("touchstart", (event) => {
    touchStartY = event.touches[0].clientY;
  });

  document.addEventListener("touchmove", (event) => {
    touchEndY = event.touches[0].clientY;

    // Calcular la diferencia entre el inicio y el final del toque solo en el eje Y
    const deltaY = touchEndY - touchStartY;

    // Rotar el modelo solo en el eje Y
    if (models.length > 0) {
      models[0].scene.rotation.y -= deltaY * 0.03; // Ajusta la sensibilidad según sea necesario
    }

    // Actualizar las coordenadas de inicio del toque
    touchStartY = touchEndY;
  });
});
