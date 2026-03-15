import { useEconomy } from '../hooks/useEconomy';
import { CoinIcon } from './CoinIcon';
import { DiamondIcon } from './DiamondIcon';

interface Props {
    leftAction?: React.ReactNode;
}

export function PremiumHeader({ leftAction }: Props) {
    const { coins, diamonds } = useEconomy();

    return (
        <div className="premium-global-header">
            <div className="header-left">
                {leftAction ? leftAction : (
                    <div className="header-user-profile">
                        <div className="header-avatar">👤</div>
                        <div className="header-username">Kullanıcı 1</div>
                    </div>
                )}
            </div>

            <div className="header-currencies">
                <div className="header-currency-badge">
                    <CoinIcon size={18} />
                    <span className="currency-value">{coins.toLocaleString()}</span>
                </div>
                <div className="header-currency-badge">
                    <DiamondIcon size={18} />
                    <span className="currency-value">{diamonds.toLocaleString()}</span>
                </div>
            </div>
        </div>
    );
}
