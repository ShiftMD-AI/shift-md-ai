import { useState } from "react";
import { Bell, Check, CheckCheck, X, Calendar, Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useNotifications, type AppNotification } from "@/hooks/useNotifications";
import { formatDistanceToNow } from "date-fns";

const typeIcons: Record<string, typeof Bell> = {
  schedule_published: Calendar,
  schedule_unpublished: Calendar,
  info: Info,
};

const NotificationItem = ({
  notification,
  onRead,
  onDismiss,
}: {
  notification: AppNotification;
  onRead: (id: string) => void;
  onDismiss: (id: string) => void;
}) => {
  const Icon = typeIcons[notification.type] || Info;
  return (
    <div
      className={cn(
        "flex items-start gap-3 px-3 py-2.5 border-b border-border last:border-b-0 transition-colors",
        !notification.read ? "bg-primary/5" : "bg-transparent"
      )}
    >
      <div className={cn(
        "mt-0.5 w-7 h-7 rounded-full flex items-center justify-center shrink-0",
        notification.type === "schedule_published" ? "bg-green-100 text-green-600" :
        notification.type === "schedule_unpublished" ? "bg-amber-100 text-amber-600" :
        "bg-muted text-muted-foreground"
      )}>
        <Icon className="w-3.5 h-3.5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm leading-tight", !notification.read && "font-semibold")}>
          {notification.title}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{notification.message}</p>
        <p className="text-[10px] text-muted-foreground/60 mt-1">
          {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
        </p>
      </div>
      <div className="flex items-center gap-0.5 shrink-0">
        {!notification.read && (
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onRead(notification.id)} title="Mark as read">
            <Check className="w-3 h-3" />
          </Button>
        )}
        <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground" onClick={() => onDismiss(notification.id)} title="Dismiss">
          <X className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
};

const NotificationBell = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, dismissNotification } = useNotifications();
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="relative text-sidebar-foreground/60 hover:text-sidebar-foreground transition-colors p-1 min-w-[44px] min-h-[44px] flex items-center justify-center" aria-label="Notifications" title="Notifications">
          <Bell className="w-4.5 h-4.5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end" sideOffset={8}>
        <div className="flex items-center justify-between px-3 py-2 border-b border-border">
          <h4 className="text-sm font-semibold">Notifications</h4>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={markAllAsRead}>
              <CheckCheck className="w-3 h-3" /> Mark all read
            </Button>
          )}
        </div>
        <ScrollArea className="max-h-[360px]">
          {notifications.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">No notifications</div>
          ) : (
            notifications.map((n) => (
              <NotificationItem
                key={n.id}
                notification={n}
                onRead={markAsRead}
                onDismiss={dismissNotification}
              />
            ))
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationBell;
