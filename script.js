const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("show");
      }
    });
  },
  { threshold: 0.12 }
);

document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

const state = {
  session: null
};

const refs = {
  searchInput: document.getElementById("top-search-input"),
  profilePill: document.getElementById("profile-pill"),
  topNotificationBadge: document.getElementById("top-notification-badge"),
  publicPostForm: document.getElementById("public-post-form"),
  publicPostFeedback: document.getElementById("public-post-feedback"),
  publicFeedList: document.getElementById("public-feed-list"),
  directMessageForm: document.getElementById("direct-message-form"),
  directMessageInput: document.getElementById("direct-message-input"),
  directMessageFeedback: document.getElementById("direct-message-feedback"),
  directMessageList: document.getElementById("direct-message-list"),
  chatStatus: document.getElementById("chat-status"),
  loginForm: document.getElementById("login-form"),
  logoutButton: document.getElementById("logout-button"),
  authStatus: document.getElementById("auth-status"),
  authFeedback: document.getElementById("auth-feedback"),
  notificationList: document.getElementById("notification-list"),
  markReadButton: document.getElementById("mark-read-button"),
  contactForm: document.getElementById("contact-form"),
  contactFeedback: document.getElementById("contact-feedback")
};

function formatTime(value) {
  try {
    return new Date(value).toLocaleString();
  } catch (error) {
    return value;
  }
}

function setActiveNav() {
  const routeKey = new URLSearchParams(window.location.search).get("view") || "home";
  document.querySelectorAll(".nav-chip").forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.nav === routeKey);
  });
}

function scrollToViewSection() {
  const routeKey = new URLSearchParams(window.location.search).get("view");
  const sectionMap = {
    network: "network-section",
    messages: "messages-section",
    jobs: "jobs-section",
    home: null
  };
  const sectionId = sectionMap[routeKey];
  if (!sectionId) {
    return;
  }
  const section = document.getElementById(sectionId);
  if (section) {
    section.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function setTopBadge(count) {
  if (!refs.topNotificationBadge) {
    return;
  }
  refs.topNotificationBadge.textContent = String(count);
  refs.topNotificationBadge.classList.toggle("hidden", !count);
}

function updateAuthUI() {
  const current = state.session;
  const isAuthenticated = Boolean(current && current.authenticated);
  if (refs.loginForm) {
    refs.loginForm.classList.toggle("hidden", isAuthenticated);
  }
  if (refs.logoutButton) {
    refs.logoutButton.classList.toggle("hidden", !isAuthenticated);
  }
  if (refs.authStatus) {
    refs.authStatus.textContent = isAuthenticated
      ? `Logged in as ${current.display_name} (${current.role})`
      : "You are not logged in.";
  }
  if (refs.profilePill) {
    refs.profilePill.textContent = isAuthenticated
      ? current.display_name.charAt(0).toUpperCase()
      : "G";
  }
  if (refs.directMessageInput) {
    refs.directMessageInput.disabled = !isAuthenticated;
  }
  if (refs.chatStatus) {
    refs.chatStatus.textContent = isAuthenticated
      ? `Signed in: ${current.username}`
      : "Login required";
  }
  setTopBadge(isAuthenticated ? current.unread_notifications : 0);
}

async function loadSession() {
  const response = await fetch("/api/session");
  const payload = await response.json();
  state.session = payload;
  updateAuthUI();
}

function renderPublicPosts(posts) {
  if (!refs.publicFeedList) {
    return;
  }
  refs.publicFeedList.innerHTML = "";
  if (!posts.length) {
    refs.publicFeedList.innerHTML = '<li class="feed-post"><p>No posts yet.</p></li>';
    return;
  }
  posts.forEach((post, index) => {
    const item = document.createElement("li");
    item.className = "feed-post";
    item.style.animationDelay = `${index * 0.04}s`;
    item.innerHTML = `
      <div class="post-head">
        <div>
          <h4>${post.name}</h4>
          <span class="post-role">${post.role}</span>
        </div>
        <span class="post-time">${formatTime(post.created_at)}</span>
      </div>
      <p>${post.message}</p>
    `;
    refs.publicFeedList.appendChild(item);
  });
}

async function loadPublicPosts() {
  try {
    const response = await fetch("/api/feed");
    if (!response.ok) {
      throw new Error("Unable to load feed.");
    }
    const payload = await response.json();
    renderPublicPosts(payload.posts || []);
  } catch (error) {
    if (refs.publicFeedList) {
      refs.publicFeedList.innerHTML = `<li class="feed-post"><p>${error.message}</p></li>`;
    }
  }
}

function renderDirectMessages(messages) {
  if (!refs.directMessageList) {
    return;
  }
  refs.directMessageList.innerHTML = "";
  if (!messages.length) {
    refs.directMessageList.innerHTML = '<li class="thread-item"><p>No direct messages yet.</p></li>';
    return;
  }
  const currentUser = state.session?.username;
  messages.forEach((entry) => {
    const mine = entry.from_username === currentUser;
    const item = document.createElement("li");
    item.className = `thread-item ${mine ? "mine" : "other"}`;
    item.innerHTML = `
      <div class="thread-bubble">
        <h4>${mine ? "You" : entry.from_username}</h4>
        <p>${entry.message}</p>
        <span class="post-time">${formatTime(entry.created_at)}</span>
      </div>
    `;
    refs.directMessageList.appendChild(item);
  });
}

async function loadDirectMessages() {
  if (!state.session?.authenticated) {
    if (refs.directMessageList) {
      refs.directMessageList.innerHTML = '<li class="thread-item"><p>Login to view direct messages.</p></li>';
    }
    return;
  }
  try {
    const response = await fetch("/api/messages");
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || "Unable to load direct messages.");
    }
    renderDirectMessages(payload.messages || []);
  } catch (error) {
    if (refs.directMessageList) {
      refs.directMessageList.innerHTML = `<li class="thread-item"><p>${error.message}</p></li>`;
    }
  }
}

function renderNotifications(list) {
  if (!refs.notificationList) {
    return;
  }
  refs.notificationList.innerHTML = "";
  if (!list.length) {
    refs.notificationList.innerHTML = '<li class="notification-item"><p>No notifications.</p></li>';
    return;
  }
  list.forEach((item) => {
    const element = document.createElement("li");
    element.className = `notification-item ${item.read ? "" : "unread"}`.trim();
    element.innerHTML = `
      <p>${item.text}</p>
      <span class="post-time">${formatTime(item.created_at)}</span>
    `;
    refs.notificationList.appendChild(element);
  });
}

async function loadNotifications() {
  if (!state.session?.authenticated) {
    renderNotifications([]);
    return;
  }
  try {
    const response = await fetch("/api/notifications");
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || "Unable to load notifications.");
    }
    renderNotifications(payload.notifications || []);
    setTopBadge(payload.unread_count || 0);
    if (state.session) {
      state.session.unread_notifications = payload.unread_count || 0;
    }
  } catch (error) {
    renderNotifications([{ text: error.message, created_at: new Date().toISOString(), read: true }]);
  }
}

if (refs.loginForm) {
  refs.loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (refs.authFeedback) {
      refs.authFeedback.textContent = "Logging in...";
    }
    const formData = new FormData(refs.loginForm);
    const body = {
      username: (formData.get("username") || "").toString().trim(),
      password: (formData.get("password") || "").toString()
    };
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Login failed.");
      }
      refs.loginForm.reset();
      state.session = {
        authenticated: true,
        username: payload.username,
        role: payload.role,
        display_name: payload.display_name,
        unread_notifications: payload.unread_notifications || 0
      };
      updateAuthUI();
      if (refs.authFeedback) {
        refs.authFeedback.textContent = "Login successful.";
      }
      await Promise.all([loadDirectMessages(), loadNotifications(), loadPublicPosts()]);
    } catch (error) {
      if (refs.authFeedback) {
        refs.authFeedback.textContent = error.message;
      }
    }
  });
}

if (refs.logoutButton) {
  refs.logoutButton.addEventListener("click", async () => {
    await fetch("/api/logout", { method: "POST" });
    state.session = { authenticated: false };
    updateAuthUI();
    if (refs.authFeedback) {
      refs.authFeedback.textContent = "Logged out.";
    }
    await Promise.all([loadDirectMessages(), loadNotifications()]);
  });
}

if (refs.publicPostForm) {
  refs.publicPostForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (refs.publicPostFeedback) {
      refs.publicPostFeedback.textContent = "Posting...";
    }
    const formData = new FormData(refs.publicPostForm);
    const body = {
      message: (formData.get("message") || "").toString().trim()
    };
    try {
      const response = await fetch("/api/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Unable to create post.");
      }
      refs.publicPostForm.reset();
      if (refs.publicPostFeedback) {
        refs.publicPostFeedback.textContent = "Post published.";
      }
      await loadPublicPosts();
    } catch (error) {
      if (refs.publicPostFeedback) {
        refs.publicPostFeedback.textContent = error.message;
      }
    }
  });
}

if (refs.directMessageForm) {
  refs.directMessageForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (refs.directMessageFeedback) {
      refs.directMessageFeedback.textContent = "Sending...";
    }
    const body = {
      message: refs.directMessageInput ? refs.directMessageInput.value.trim() : ""
    };
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Unable to send message.");
      }
      if (refs.directMessageInput) {
        refs.directMessageInput.value = "";
      }
      if (refs.directMessageFeedback) {
        refs.directMessageFeedback.textContent = "Message sent.";
      }
      await Promise.all([loadDirectMessages(), loadNotifications()]);
    } catch (error) {
      if (refs.directMessageFeedback) {
        refs.directMessageFeedback.textContent = error.message;
      }
    }
  });
}

if (refs.markReadButton) {
  refs.markReadButton.addEventListener("click", async () => {
    const response = await fetch("/api/notifications/read-all", { method: "POST" });
    if (response.ok) {
      await loadNotifications();
    }
  });
}

if (refs.contactForm) {
  refs.contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (refs.contactFeedback) {
      refs.contactFeedback.textContent = "Submitting...";
    }
    const formData = new FormData(refs.contactForm);
    const body = {
      name: (formData.get("name") || "").toString().trim(),
      email: (formData.get("email") || "").toString().trim(),
      organization: (formData.get("organization") || "").toString().trim()
    };
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Unable to submit request.");
      }
      refs.contactForm.reset();
      if (refs.contactFeedback) {
        refs.contactFeedback.textContent = "Request submitted.";
      }
    } catch (error) {
      if (refs.contactFeedback) {
        refs.contactFeedback.textContent = error.message;
      }
    }
  });
}

if (refs.searchInput) {
  refs.searchInput.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") {
      return;
    }
    event.preventDefault();
    const keyword = refs.searchInput.value.trim().toLowerCase();
    if (!keyword) {
      return;
    }
    if (keyword.includes("job") || keyword.includes("hire")) {
      window.location.href = "/jobs";
      return;
    }
    if (keyword.includes("message") || keyword.includes("chat")) {
      window.location.href = "/messages";
      return;
    }
    window.location.href = "/network";
  });
}

async function initialize() {
  setActiveNav();
  scrollToViewSection();
  await loadSession();
  await Promise.all([loadPublicPosts(), loadDirectMessages(), loadNotifications()]);
}

initialize();
setInterval(async () => {
  await loadSession();
  await Promise.all([loadPublicPosts(), loadDirectMessages(), loadNotifications()]);
}, 10000);
