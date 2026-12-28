import 'dart:async';

import 'package:firebase_analytics/firebase_analytics.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import 'platform.dart';

/// Firebase Analytics & Google Ads / AdMob conversion tracker (D-190).
///
/// Tracks screen views, sign-ups, logins, CBT completions, Premium checkouts/purchases, rewarded unlocks, and
/// AdMob impression-level ad revenue (`ad_impression` from `onPaidEvent`) for AdMob & Google Ads attribution.
///
/// Privacy & Consent Mode v2:
/// - Defaults in AndroidManifest start conservative (`ad_storage`, `ad_user_data`, `ad_personalization` = false).
/// - Under 13 (`child`): analytics collection is disabled completely.
/// - 13–17 or unknown: ad storage / ad user data / ad personalisation always stay false.
/// - 18+ (`adult`): ad signals are enabled ONLY after UMP consent (EEA/UK/Switzerland) or NDPA consent (elsewhere).
/// - Desktop (Windows/Linux) and builds without `google-services.json` safely no-op.
class Analytics {
  Analytics._();
  static final instance = Analytics._();

  FirebaseAnalytics? _fa;
  bool _triedInit = false;
  String? _lastConsentKey;

  bool get _supported => !kIsWeb && !isDesktop && (defaultTargetPlatform == TargetPlatform.android || defaultTargetPlatform == TargetPlatform.iOS);

  Future<FirebaseAnalytics?> _ensure() async {
    if (!_supported) return null;
    if (_fa != null) return _fa;
    if (_triedInit) return null;
    _triedInit = true;
    try {
      if (Firebase.apps.isEmpty) await Firebase.initializeApp();
      _fa = FirebaseAnalytics.instance;
      return _fa;
    } catch (e) {
      debugPrint('Analytics off: $e');
      return null;
    }
  }

  /// Initializes Firebase Analytics once per app launch. Safe to call repeatedly.
  Future<void> init() async {
    await _ensure();
  }

  /// Syncs Google Consent Mode v2 flags with the student's age group and UMP / NDPA ad consent.
  Future<void> syncConsent({required String ageGroup, required bool personalizedAdsAllowed, bool analyticsAllowed = true}) async {
    final key = '$ageGroup|$personalizedAdsAllowed|$analyticsAllowed';
    if (_lastConsentKey == key) return;
    _lastConsentKey = key;
    final fa = await _ensure();
    if (fa == null) return;
    try {
      if (ageGroup == 'child') {
        await fa.setAnalyticsCollectionEnabled(false);
        await fa.setConsent(
          adStorageConsentGranted: false,
          adUserDataConsentGranted: false,
          adPersonalizationSignalsConsentGranted: false,
          analyticsStorageConsentGranted: false,
        );
        return;
      }
      final allowAdSignals = ageGroup == 'adult' && personalizedAdsAllowed;
      await fa.setAnalyticsCollectionEnabled(analyticsAllowed);
      await fa.setConsent(
        adStorageConsentGranted: allowAdSignals,
        adUserDataConsentGranted: allowAdSignals,
        adPersonalizationSignalsConsentGranted: allowAdSignals,
        analyticsStorageConsentGranted: analyticsAllowed,
      );
      await fa.setUserProperty(name: 'age_group', value: ageGroup);
    } catch (_) {}
  }

  Future<void> setUser(String? uid, {String? planTier, String? ageGroup}) async {
    final fa = await _ensure();
    if (fa == null) return;
    try {
      await fa.setUserId(id: uid);
      if (planTier != null) await fa.setUserProperty(name: 'plan_tier', value: planTier);
      if (ageGroup != null) await fa.setUserProperty(name: 'age_group', value: ageGroup);
    } catch (_) {}
  }

  void logScreen(String screenName) {
    if (!_supported) return;
    final clean = screenName.trim().isEmpty ? '/' : screenName.trim();
    unawaited(() async {
      final fa = await _ensure();
      if (fa == null) return;
      try {
        await fa.logScreenView(screenName: clean, screenClass: clean);
      } catch (_) {}
    }());
  }

  /// Official GA4 `ad_impression` event fed from AdMob `onPaidEvent` (Impression-Level Ad Revenue).
  /// Links AdMob revenue directly into Firebase Analytics & Google Ads tROAS / LTV bidding.
  void logAdImpression({
    required String format,
    required String placement,
    required String adUnitId,
    required double valueUsd,
    required String currency,
    String? adSource,
  }) {
    if (!_supported) return;
    unawaited(() async {
      final fa = await _ensure();
      if (fa == null) return;
      try {
        await fa.logAdImpression(
          adPlatform: 'AdMob',
          adSource: (adSource != null && adSource.isNotEmpty) ? adSource : 'Google AdMob',
          adFormat: format,
          adUnitName: placement.isNotEmpty ? '${format}_$placement' : adUnitId,
          value: valueUsd,
          currency: currency.isNotEmpty ? currency : 'USD',
        );
      } catch (_) {}
    }());
  }

  void logAdRewardUnlocked({required String kind, String? itemRef}) {
    _log('ad_reward_unlocked', {
      'reward_kind': kind,
      if (itemRef != null && itemRef.isNotEmpty) 'item_ref': itemRef.length > 40 ? itemRef.substring(0, 40) : itemRef,
    });
  }

  void logSignUp(String method) {
    if (!_supported) return;
    unawaited(() async {
      final fa = await _ensure();
      if (fa == null) return;
      try {
        await fa.logSignUp(signUpMethod: method);
      } catch (_) {}
    }());
  }

  void logLogin(String method) {
    if (!_supported) return;
    unawaited(() async {
      final fa = await _ensure();
      if (fa == null) return;
      try {
        await fa.logLogin(loginMethod: method);
      } catch (_) {}
    }());
  }

  void logExamStarted({required String mode, String? exam, int? questions}) {
    _log('cbt_started', {'mode': mode, if (exam != null && exam.isNotEmpty) 'exam': exam, 'question_count': ?questions});
  }

  void logExamCompleted({required String mode, String? exam, int? scorePct}) {
    _log('cbt_completed', {'mode': mode, if (exam != null && exam.isNotEmpty) 'exam': exam, 'score_pct': ?scorePct});
  }

  void logBeginCheckout({required String planCode, double? valueNgn}) {
    if (!_supported) return;
    unawaited(() async {
      final fa = await _ensure();
      if (fa == null) return;
      try {
        await fa.logBeginCheckout(
          currency: 'NGN',
          value: valueNgn,
          items: [AnalyticsEventItem(itemId: planCode, itemName: planCode, itemCategory: 'premium', price: valueNgn, quantity: 1)],
        );
      } catch (_) {}
    }());
  }

  void logPurchase({required String planCode, double? valueNgn, String? method}) {
    if (!_supported) return;
    unawaited(() async {
      final fa = await _ensure();
      if (fa == null) return;
      try {
        await fa.logPurchase(
          currency: 'NGN',
          value: valueNgn,
          items: [AnalyticsEventItem(itemId: planCode, itemName: planCode, itemCategory: 'premium', price: valueNgn, quantity: 1)],
          parameters: {if (method != null && method.isNotEmpty) 'payment_method': method},
        );
      } catch (_) {}
    }());
  }

  void _log(String name, Map<String, Object> params) {
    if (!_supported) return;
    unawaited(() async {
      final fa = await _ensure();
      if (fa == null) return;
      try {
        await fa.logEvent(name: name, parameters: params);
      } catch (_) {}
    }());
  }
}

/// Sends clean route/screen views to Firebase Analytics on every navigation change.
class AnalyticsRouteObserver extends NavigatorObserver {
  void _track(Route<dynamic>? route) {
    if (route is! PageRoute) return;
    final name = route.settings.name;
    if (name != null && name.isNotEmpty) Analytics.instance.logScreen(name);
  }

  @override
  void didPush(Route<dynamic> route, Route<dynamic>? previousRoute) => _track(route);

  @override
  void didReplace({Route<dynamic>? newRoute, Route<dynamic>? oldRoute}) => _track(newRoute);

  @override
  void didPop(Route<dynamic> route, Route<dynamic>? previousRoute) => _track(previousRoute);
}
