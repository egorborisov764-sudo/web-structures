import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function loadModel(containerId, modelUrl) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // 1. Очистка контента (текста или кнопок), но фон пока оставляем для красоты
    container.innerHTML = '';

    // 2. Генерируем лоадер
    const loaderDiv = document.createElement('div');
    loaderDiv.className = 'loader-overlay';
    loaderDiv.innerHTML = `
        <div style="color: #666; font-size: 0.9rem; font-weight: bold;">Загрузка 3D...</div>
        <div class="progress-bar">
            <div class="progress-fill" style="width: 0%;"></div>
        </div>
    `;
    container.appendChild(loaderDiv);
    const progressFill = loaderDiv.querySelector('.progress-fill');

    // 3. Сцена и камера
    const scene = new THREE.Scene();
    scene.background = null; 

    const camera = new THREE.PerspectiveCamera(
        45, 
        container.clientWidth / container.clientHeight, 
        0.1, 
        1000
    );

    // 4. Рендерер с прозрачностью (alpha: true)
    const renderer = new THREE.WebGLRenderer({ 
        antialias: true, 
        alpha: true 
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Оптимизация для Retina
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    
    container.appendChild(renderer.domElement);

    // 5. Контроллеры
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 2.0;

    // 6. Освещение (из окружения)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment(renderer);
    scene.environment = pmremGenerator.fromScene(roomEnv).texture;

    // 7. ЗАГРУЗКА
    const loader = new GLTFLoader();
    loader.load(
        modelUrl,
        (gltf) => {
            const model = gltf.scene;
            fitCameraToObject(camera, model, controls);
            scene.add(model);
            
            // ВАЖНО: Убираем фоновую картинку (превью), когда 3D готово
            container.style.backgroundImage = 'none';
            
            // Плавное исчезновение лоадера
            loaderDiv.style.opacity = '0';
            setTimeout(() => loaderDiv.remove(), 300);
        },
        (xhr) => {
            if (xhr.lengthComputable) {
                const percent = (xhr.loaded / xhr.total) * 100;
                progressFill.style.width = percent + '%';
            }
        },
        (error) => {
            console.error('Ошибка:', error);
            loaderDiv.innerHTML = `
                <div class="error-msg" style="background: white; padding: 10px; border-radius: 5px;">
                    ❌ Ошибка файла<br>
                    <small>.glb не найден</small>
                </div>`;
        }
    );

    // 8. Анимация
    function animate() {
        const id = requestAnimationFrame(animate);
        // Если контейнер удален из DOM, останавливаем цикл для экономии ресурсов
        if (!document.body.contains(container)) {
            cancelAnimationFrame(id);
            return;
        }
        controls.update(); 
        renderer.render(scene, camera);
    }
    animate();

    // 9. Resize
    const resizeObserver = new ResizeObserver(() => {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    });
    resizeObserver.observe(container);
}

function fitCameraToObject(camera, object, controls) {
    const box = new THREE.Box3().setFromObject(object);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);

    const fov = camera.fov * (Math.PI / 180);
    let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * 1.5;
    
    camera.position.set(center.x + cameraZ, center.y + (cameraZ / 2), center.z + cameraZ);
    camera.lookAt(center);

    controls.target.copy(center);
    controls.update();
}
