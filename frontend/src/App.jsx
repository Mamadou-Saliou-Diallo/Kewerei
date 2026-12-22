import { useState } from 'react';
import Membres from './pages/Membres';
import Cotisations from './pages/Cotisations';
import Pays from './pages/Pays';
import Rapports from './pages/Rapports';
import './App.css';

function App() {
  const [pageActive, setPageActive] = useState('dashboard');

  const afficherPage = (page) => {
    setPageActive(page);
  };

  return (
    <div className="app-container">

      {/* BARRE SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">K</div>
          <div>
            <h2>KÉWÉRÉ</h2>
            <span>Gestion des cotisations</span>
          </div>
        </div>

        <p className="menu-label">MENU PRINCIPAL</p>

        <nav>
          <a
            href="#"
            className={pageActive === 'dashboard' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault();
              afficherPage('dashboard');
            }}
          >
            Tableau de bord
          </a>

          <a
            href="#"
            className={pageActive === 'membres' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault();
              afficherPage('membres');
            }}
          >
            Membres
          </a>

          <a
            href="#"
            className={pageActive === 'cotisations' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault();
              afficherPage('cotisations');
            }}
          >
            Cotisations
          </a>

          <a
            href="#"
            className={pageActive === 'pays' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault();
              afficherPage('pays');
            }}
          >
            Pays
          </a>

          <a
            href="#"
            className={pageActive === 'rapports' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault();
              afficherPage('rapports');
            }}
          >
            Rapports
          </a>
        </nav>

        <div className="sidebar-bottom">
          <a
            href="#"
            onClick={(e) => e.preventDefault()}
          >
            Paramètres
          </a>

          <div className="admin-profile">
            <div className="avatar">MD</div>
            <div>
              <strong>Administrateur</strong>
              <span>Gestionnaire KÉWÉRÉ</span>
            </div>
          </div>
        </div>
      </aside>

      {/* CONTENU PRINCIPAL */}
      <main className="main-content">

        {/* TABLEAU DE BORD */}
        {pageActive === 'dashboard' ? (
          <>
            <header className="topbar">
              <div>
                <h1>Tableau de bord</h1>
                <p>Bienvenue dans votre espace de gestion.</p>
              </div>
              <div className="avatar">MD</div>
            </header>

            <section className="welcome">
              <div>
                <span>ASSOCIATION KÉWÉRÉ</span>
                <h2>
                  La gestion de vos cotisations, en toute simplicité.
                </h2>
                <p>
                  Suivez les membres et les contributions de votre association.
                </p>
              </div>
              <div className="welcome-symbol">K</div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-heading">Total des membres</div>
                <h2>111</h2>
                <p>Membres enregistrés</p>
              </div>

              <div className="stat-card">
                <div className="stat-heading">Montant attendu</div>
                <h2>1 332 000</h2>
                <p>FCFA sur l'année</p>
              </div>

              <div className="stat-card">
                <div className="stat-heading">Total encaissé</div>
                <h2>0</h2>
                <p>FCFA enregistrés</p>
              </div>

              <div className="stat-card">
                <div className="stat-heading">Reste à recouvrer</div>
                <h2>1 332 000</h2>
                <p>FCFA à recouvrer</p>
              </div>
            </section>

            <section className="content-grid">
              <div className="panel">
                <h3>Suivi des cotisations</h3>
                <p className="muted">
                  Vue générale de la situation annuelle
                </p>
                <div className="empty-chart">
                  <p>Les statistiques des paiements apparaîtront ici.</p>
                </div>
              </div>

              <div className="panel">
                <h3>Actions rapides</h3>

                <button
                  className="action-button"
                  onClick={() => afficherPage('membres')}
                >
                  Ajouter un membre
                </button>

                <button
                  className="action-button"
                  onClick={() => afficherPage('cotisations')}
                >
                  Consulter les cotisations
                </button>

                <button
                  className="action-button"
                  onClick={() => afficherPage('rapports')}
                >
                  Consulter les rapports
                </button>
              </div>
            </section>

            <footer>
              KÉWÉRÉ © 2026 - Gestion des cotisations
            </footer>
          </>
        ) : pageActive === 'membres' ? (
          <>
            <header className="topbar">
              <div>
                <h1>Membres</h1>
                <p>Gestion des membres de l'association KÉWÉRÉ.</p>
              </div>
              <div className="avatar">MD</div>
            </header>

            <Membres />
          </>
        ) : pageActive === 'cotisations' ? (
          <>
            <header className="topbar">
              <div>
                <h1>Cotisations</h1>
                <p>Gestion des cotisations de l'association KÉWÉRÉ.</p>
              </div>
              <div className="avatar">MD</div>
            </header>

            <Cotisations />
          </>
        ) : pageActive === 'pays' ? (
          <>
            <header className="topbar">
              <div>
                <h1>Pays</h1>
                <p>Gestion des pays de l'association KÉWÉRÉ.</p>
              </div>
              <div className="avatar">MD</div>
            </header>

            <Pays />
          </>
        ) : pageActive === 'rapports' ? (
          <>
            <header className="topbar">
              <div>
                <h1>Rapports</h1>
                <p>Consultez les rapports de l'association KÉWÉRÉ.</p>
              </div>
              <div className="avatar">MD</div>
            </header>

            <Rapports />
          </>
        ) : null}

      </main>
    </div>
  );
}

export default App;
