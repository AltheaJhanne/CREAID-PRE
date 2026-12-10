import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { updateUserPresenceApi } from "../api/users";
import { useNotifications } from "../Context/NotificationContext";
import "../styles/Topbar.css";
import WalkInAppointmentModal
  from "./WalkInAppointmentModal";


function useWindowWidth() {

  const [width, setWidth] =
    useState(window.innerWidth);

  useEffect(() => {

    const handler = () =>
      setWidth(window.innerWidth);

    window.addEventListener(
      "resize",
      handler
    );

    return () =>
      window.removeEventListener(
        "resize",
        handler
      );

  }, []);

  return width;
}

function Topbar({
  onMobileMenuClick,
  isMobile
}) {

  const [showNotif, setShowNotif]
    = useState(false);

  const [showProfile, setShowProfile]
    = useState(false);

  const [
    showLogoutConfirm,
    setShowLogoutConfirm
  ] = useState(false);

  const [showOverflow, setShowOverflow]
    = useState(false);

  const [showWalkInModal, setShowWalkInModal] 
  = useState(false);

  const [avatarUrl, setAvatarUrl]
    = useState("");
  
  const [fullName, setFullName]
   = useState("");

  const navigate = useNavigate();

const {
  counts,
  total,
  loading,
  error,
  refreshNotifications
} = useNotifications();

const notificationItems = [
  {
    id: "calendar",
    title: "Pending Appointments",
    description: "Appointments awaiting verification",
    icon: "bi-calendar-check",
    count: counts.calendar,
    to: "/calendar"
  },
  {
    id: "payments",
    title: "Pending Payments",
    description: "Payments awaiting settlement or verification",
    icon: "bi-credit-card",
    count: counts.payments,
    to: "/payments"
  },
  {
    id: "users",
    title: "Leave Requests",
    description: "Dentist leave requests awaiting approval",
    icon: "bi-person-check",
    count: counts.users,
    to: "/users/dentists"
  },
  {
    id: "inbox",
    title: "Unread Messages",
    description: "New incoming messages",
    icon: "bi-envelope",
    count: counts.inbox,
    to: "/inbox"
  }
].filter(item => item.count > 0);

  const role =
    localStorage.getItem("role");

  const width = useWindowWidth();

  const branchHidden = width <= 900;

  const notifHidden = width <= 600;

  const showOverflowBtn =
    branchHidden;

  // FETCH AVATAR
  useEffect(() => {

  async function fetchAvatar()
  {
    try
    {
      const user =
        JSON.parse(
          localStorage.getItem("user")
        );

      if (!user) return;

      setAvatarUrl(
        user.avatar_url || ""
      );

      setFullName(
        user.full_name ||
        `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
        role ||
        "User"
      );
    }
    catch(err)
    {
      console.log(err);
    }
  }

  fetchAvatar();

  const handleUserUpdate =
  () =>
  {
    fetchAvatar();
  };

  window.addEventListener(
    "userUpdated",
    handleUserUpdate
  );

  return () =>
  {
    window.removeEventListener(
      "userUpdated",
      handleUserUpdate
    );
  };

}, []);

  // CLOSE DROPDOWNS
  useEffect(() => {

    const handleClickOutside = (e) => {

      if (
        !e.target.closest(".icon-wrapper")
      ) {

        setShowNotif(false);

        setShowProfile(false);

        setShowOverflow(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleClickOutside
    );

    return () =>
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );

  }, []);

  // LOGOUT
  const handleLogout = async () =>
{
  const currentUser =
    JSON.parse(
      localStorage.getItem("user")
    );

  console.log(
    "LOGGING OUT USER:",
    currentUser
  );

  if(currentUser?.id)
  {
    try
    {
      const result =
        await updateUserPresenceApi(
          currentUser.id,
          false
        );

      console.log(
        "OFFLINE RESPONSE:",
        result
      );
    }
    catch(err)
    {
      console.error(
        "FAILED TO SET OFFLINE:",
        err
      );
    }
  }

  await supabase.auth.signOut();

  localStorage.removeItem("role");
  localStorage.removeItem("user");

  navigate("/");
};

  // CLOSE ALL MENUS
const closeAll = () => {
  setShowNotif(false);
  setShowProfile(false);
  setShowOverflow(false);
};

// TOGGLE NOTIFICATIONS
const toggleNotifications = () => {
  const next = !showNotif;

  setShowNotif(next);
  setShowProfile(false);
  setShowOverflow(false);

  if (next) {
    refreshNotifications();
  }
};

// NOTIFICATION DROPDOWN
const renderNotificationDropdown = () => (
  <div className="dropdown notif-dropdown">

    <div className="notif-header">
      <h4>Notifications</h4>

      {total > 0 && (
        <span className="notif-total">
          {total} pending
        </span>
      )}
    </div>

    <div className="notif-list">

      {loading ? (
        <div className="notif-empty">
          <span className="notif-spinner" />
          <p>Loading notifications...</p>
        </div>
      ) : (
        <>
          {error && (
            <div className="notif-error">
              Unable to refresh notifications.

              <button
                type="button"
                onClick={refreshNotifications}
              >
                Retry
              </button>
            </div>
          )}

          {notificationItems.length === 0 ? (
            !error && (
              <div className="notif-empty">
                <i className="bi bi-bell-slash" />
                <h5>You're all caught up!</h5>
                <p>No pending notifications.</p>
              </div>
            )
          ) : (
            notificationItems.map(item => (
              <button
                type="button"
                key={item.id}
                className="notif-action-item"
                onClick={() => {
                  closeAll();
                  navigate(item.to);
                }}
              >
                <span
                  className={`notif-type-icon ${item.id}`}
                >
                  <i className={`bi ${item.icon}`} />
                </span>

                <span className="notif-content">
                  <strong>{item.title}</strong>
                  <small>{item.description}</small>
                </span>

                <span className="notif-item-count">
                  {item.count}
                </span>

                <i className="bi bi-chevron-right notif-arrow" />
              </button>
            ))
          )}
        </>
      )}

    </div>

  </div>
);

  return (
    <>

      <header className="topbar">

        {/* LEFT */}
        <div className="topbar-left">

          {isMobile && (

            <button
              className="hamburger-btn"
              onClick={onMobileMenuClick}
              title="Menu"
            >
              <span />
              <span />
              <span />
            </button>

          )}

          {/* NEW PATIENT */}
          <button
            className="new-patient-btn"
            onClick={() =>
              navigate("/patients/new")
            }
          >
            <span>+ </span>

            <span className="btn-label">
              New Patient
            </span>

          </button>

          <button
  className="walkin-btn"
  onClick={() =>
    setShowWalkInModal(true)
  }
>
  <span>+</span>

  <span className="btn-label">
    Make Appointment
  </span>
</button>

        </div>

        {/* RIGHT */}
        <div className="topbar-right">


          {/* NOTIFICATIONS */}
{!notifHidden && (
  <div className="icon-wrapper notif-btn-wrapper">

    <button
      type="button"
      className="icon-btn notif-btn"
      onClick={toggleNotifications}
      title="Notifications"
      aria-label={`Notifications: ${total} pending`}
      aria-expanded={showNotif}
    >
      <i className="bi bi-bell"></i>

      {total > 0 && (
        <span className="notif-count-badge">
          {total > 99 ? "99+" : total}
        </span>
      )}
    </button>

    {showNotif && renderNotificationDropdown()}

  </div>
)}

          {/* PROFILE */}
          <div className="icon-wrapper">

            <button
              className="profile-btn"
              onClick={() => {

                setShowProfile(
                  !showProfile
                );

                setShowNotif(false);

                setShowOverflow(false);
              }}
            >

              {/* AVATAR */}
              <span className="avatar-chip">

                {avatarUrl ? (

                  <img
                    src={avatarUrl}
                    alt="avatar"
                    className="topbar-avatar-image"
                  />

                ) : (

                  role
                    ?.charAt(0)
                    .toUpperCase()

                )}

              </span>

              <span className="username">
                {fullName}
              </span>

              <span className="chevron">
              <i
                className={`bi ${
                  showProfile ? "bi-chevron-up" : "bi-chevron-down"
                }`}
              ></i>
            </span>

            </button>

            {/* DROPDOWN */}
            {showProfile && (

              <div className="dropdown profile-dropdown">

                <div className="dropdown-user-info">

                  <span className="avatar-chip large">

                    {avatarUrl ? (

                      <img
                        src={avatarUrl}
                        alt="avatar"
                        className="topbar-avatar-image"
                      />

                    ) : (

                      role
                        ?.charAt(0)
                        .toUpperCase()

                    )}

                  </span>

                  <div>

                    <p className="dropdown-role">
                      {fullName}
                    </p>

                    <p className="dropdown-sub">
                      Logged in
                    </p>

                  </div>

                </div>

                <hr className="dropdown-divider" />

                <div
                  className="dropdown-item"
                  onClick={() => {

                    closeAll();

                    navigate("/myaccount");
                  }}
                >
                  <i className="bi bi-person-circle"></i>
                <span>My Account</span>
                </div>

                <div
                className="dropdown-item logout"
                onClick={() =>
                {
                  console.log("Logout clicked");

                  setShowProfile(false);

                  setShowNotif(false);

                  setShowOverflow(false);

                  setShowLogoutConfirm(true);
                }}
              >
                <i className="bi bi-box-arrow-right"></i>
              <span>Logout</span>
              </div>

              </div>

            )}

          </div>

          {/* OVERFLOW */}
          {showOverflowBtn && (

            <div className="icon-wrapper">

              <button
                className="overflow-btn"
                onClick={() => {

                  const next =
                    !showOverflow;

                  setShowNotif(false);

                  setShowProfile(false);

                  setShowOverflow(next);
                }}
                title="More options"
              >
                •••
              </button>

              {showOverflow && (

                <div className="overflow-dropdown">

                  

                  {notifHidden && (
                    <div
                      className="overflow-item"
                      onClick={toggleNotifications}
                    >
                      <i className="bi bi-bell"></i>

                      <span>Notifications</span>

                      {total > 0 && (
                        <span className="overflow-notif-dot">
                          {total > 99 ? "99+" : total}
                        </span>
                      )}
                    </div>
                  )}

            </div>

              )}

              {notifHidden &&
                showNotif &&
                renderNotificationDropdown()}

            </div>

          )}

        </div>

      </header>

      {/* LOGOUT MODAL */}
      {console.log("showLogoutConfirm =", showLogoutConfirm)}

      {/* LOGOUT MODAL */}
{showLogoutConfirm && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(21,14,67,0.55)",
      zIndex: 999999,
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }}
    onClick={(e) =>
    {
      if(e.target === e.currentTarget)
      {
        setShowLogoutConfirm(false);
      }
    }}
  >
    <div
      style={{
        background: "white",
        padding: "32px 28px",
        borderRadius: "18px",
        width: "340px",
        textAlign: "center",
        boxShadow: "0 20px 60px rgba(21,14,67,0.25)"
      }}
    >
      <h3>
        Log Out
      </h3>

      <p>
        Are you sure you want to log out?
      </p>

      <div
        style={{
          display: "flex",
          gap: "10px",
          marginTop: "24px"
        }}
      >
        <button
          className="btn cancel"
          onClick={() =>
            setShowLogoutConfirm(false)
          }
        >
          Cancel
        </button>

        <button
          className="btn confirm"
          onClick={handleLogout}
        >
          Yes, Log Out
        </button>
      </div>
    </div>
  </div>
)}

      <WalkInAppointmentModal
  open={showWalkInModal}
  onClose={() =>
    setShowWalkInModal(false)
  }
/>

    </>
  );
}

export default Topbar;