import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = CAPBridgeViewController()
        window?.makeKeyAndVisible()

        // iPad с окнами (iPadOS 26+): не даём системе открыть игру узким «телефонным» окошком —
        // минимальный размер окна = почти весь экран, так игра стартует развёрнутой.
        if UIDevice.current.userInterfaceIdiom == .pad, let limits = windowScene.sizeRestrictions {
            let screen = windowScene.screen.bounds.size
            let side = min(screen.width, screen.height)
            limits.minimumSize = CGSize(width: side * 0.75, height: side)
        }

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
