package id.phandu.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews

class PhanduWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            val views = RemoteViews(context.packageName, R.layout.widget_phandu)

            // Ketuk widget untuk membuka PWA PHANDU
            val openAppIntent = Intent(
                Intent.ACTION_VIEW,
                Uri.parse("https://web-ecru-tau-fg7wa9tva5.vercel.app/home")
            )
            val pendingIntent = PendingIntent.getActivity(
                context,
                0,
                openAppIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)

            views.setTextViewText(R.id.widget_title, "PHANDU Â· Siaga Bencana")
            views.setTextViewText(R.id.widget_status, "Gunung Merapi: SIAGA â†‘")
            views.setTextViewText(
                R.id.widget_sub,
                "Sumber: MAGMA Indonesia, PVMBG Â· Ketuk untuk buka"
            )

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}

