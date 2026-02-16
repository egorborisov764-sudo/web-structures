import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Находим элементы DOM
const fileInput = document.querySelector('input[type="file"]');
const previewContainer = document.getElementById('preview-container');
const hiddenInput = document.getElementById('id_image_data');
const submitBtn = document.getElementById('submit-btn');

// Слушаем изменение файла
if (fileInput) {
    fileInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            // Создаем временную ссылку на файл (Blob URL)
            const url = URL.createObjectURL(file);
            generateThumbnail(url);
        }
    });
}

function generateThumbnail(modelUrl) {
    previewContainer.innerHTML = 'Генерация...';

    // 1. Настройка сцены (Off-screen render)
    const width = 300;
    const height = 200;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff); // Белый фон

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    
    // ВАЖНО: preserveDrawingBuffer: true нужен для скриншота
    const renderer = new THREE.WebGLRenderer({ 
        antialias: true, 
        preserveDrawingBuffer: true 
    });
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Очищаем контейнер и добавляем канвас
    previewContainer.innerHTML = '';
    previewContainer.appendChild(renderer.domElement);

    // Свет
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
    dirLight.position.set(5, 10, 7);
    scene.add(dirLight);

    // 2. Загрузка
    const loader = new GLTFLoader();
    loader.load(modelUrl, (gltf) => {
        const model = gltf.scene;

        // Центрирование модели
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        
        model.position.sub(center); // Центр в 0,0,0
        scene.add(model);

        // Настройка камеры
        const fov = camera.fov * (Math.PI / 180);
        let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * 1.5;
        camera.position.set(cameraZ * 0.5, cameraZ * 0.5, cameraZ);
        camera.lookAt(0, 0, 0);

        // 3. Рендер кадра
        renderer.render(scene, camera);

        // 4. Фотографирование (Canvas -> Base64)
        const dataURL = renderer.domElement.toDataURL('image/jpeg', 0.8);

        // 5. Сохраняем в скрытый инпут и активируем кнопку
        if (hiddenInput) hiddenInput.value = dataURL;
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerText = "Загрузить в базу";
        }

        console.log("Скриншот создан!");

        // Очистка памяти
        URL.revokeObjectURL(modelUrl);
    }, undefined, (err) => {
        console.error(err);
        previewContainer.innerHTML = 'Ошибка генерации превью';
    });
}
