import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        // iPad с окнами (iPadOS 26+): у приложения нет API «развернуться на весь экран»,
        // поэтому просим минимальный размер окна = весь экран — так игра всегда во весь iPad.
        // Ставим ДО создания окна: если менять размер уже показанного окна, WebView не перестраивается.
        if UIDevice.current.userInterfaceIdiom == .pad, let limits = windowScene.sizeRestrictions {
            limits.minimumSize = windowScene.screen.bounds.size
        }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = CAPBridgeViewController()
        window?.makeKeyAndVisible()


        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
