import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding, withViewTransitions } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './_shared/api/interceptor';
import { provideToastr } from 'ngx-toastr';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),

    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions(),
    ),

    provideAnimationsAsync(),

    provideHttpClient(withInterceptors([authInterceptor])),

    provideToastr({
      timeOut:            4000,
      positionClass:      'toast-top-right',
      preventDuplicates:  true,
      resetTimeoutOnDuplicate: true,
      progressBar:        true,
      progressAnimation:  'decreasing',
      closeButton:        true,
      tapToDismiss:       true,
      newestOnTop:        true,
      maxOpened:          5,
      autoDismiss:        false,
      iconClasses: {
        error:   'toast-error',
        info:    'toast-info',
        success: 'toast-success',
        warning: 'toast-warning',
      },
    }),
  ],
};
