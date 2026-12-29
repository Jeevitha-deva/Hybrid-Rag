
function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <h2>Hybrid RAG</h2>
        <p>AI Knowledge Platform</p>
      </div>

      <nav>
        <a href="#dashboard" className="active">
          Dashboard
        </a>

        <a href="#documents">
          Documents
        </a>

        <a href="#retrieval">
          Retrieval
        </a>

        <a href="#settings">
          Settings
        </a>
      </nav>

      <div className="sidebar-footer">
        <p>Hybrid RAG Pipeline</p>
        <span>Version 1.0</span>
      </div>
    </aside>
  );
}

export default Sidebar;
