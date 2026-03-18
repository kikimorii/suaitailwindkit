import { Header } from './components/header/Header'
import { DesktopMenu } from './components/header/DesktopMenu'
import { MobileMenu } from './components/header/MobileMenu'
import { Script } from './components/header/Script'

export const App = () => {

    return (
        <>
            <Header></Header>
            <DesktopMenu></DesktopMenu>
            <MobileMenu></MobileMenu>
            {/* <Script module={true} strategy={'afterInteractive'} src={'/assets/main.js'}></Script> */}
        </>
    )
}