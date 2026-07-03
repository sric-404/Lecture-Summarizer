import { Plus, MessageSquare, LogOut, PanelLeftClose, PanelLeft, Trash2 } from 'lucide-react';

export default function Sidebar({
  chats,
  activeChatId,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  user,
  onSignOut,
  collapsed,
  onToggleCollapsed,
}) {
  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-top">
        {!collapsed && <span className="sidebar-brand">Lecture Summarizer</span>}
        <button className="icon-btn" onClick={onToggleCollapsed} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {collapsed ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <button className="new-chat-btn" onClick={onNewChat}>
        <Plus size={16} />
        {!collapsed && <span>New summary</span>}
      </button>

      <div className="sidebar-section-label">{!collapsed && 'Previous chats'}</div>

      <div className="chat-list">
        {chats.length === 0 && !collapsed && (
          <div className="chat-list-empty">No summaries yet — start one above.</div>
        )}
        {chats.map((chat) => (
          <div
            key={chat.id}
            className={`chat-list-item ${chat.id === activeChatId ? 'active' : ''}`}
            onClick={() => onSelectChat(chat.id)}
            title={chat.title}
          >
            <MessageSquare size={15} className="chat-list-icon" />
            {!collapsed && (
              <>
                <span className="chat-list-title">{chat.title}</span>
                <button
                  className="chat-list-delete"
                  onClick={(e) => { e.stopPropagation(); onDeleteChat(chat.id); }}
                  title="Delete"
                >
                  <Trash2 size={13} />
                </button>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-user">
          {user.picture ? (
            <img src={user.picture} alt="" className="sidebar-avatar" />
          ) : (
            <div className="sidebar-avatar sidebar-avatar-fallback">
              {user.name?.[0]?.toUpperCase() || '?'}
            </div>
          )}
          {!collapsed && (
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user.name}</div>
              <div className="sidebar-user-email">{user.email}</div>
            </div>
          )}
        </div>
        <button className="icon-btn" onClick={onSignOut} title="Sign out">
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
}
