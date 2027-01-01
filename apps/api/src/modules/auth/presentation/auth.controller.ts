import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Patch, Post, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  API_ROUTES,
  type ChangePasswordInput,
  changePasswordSchema,
  type CurrentUser,
  type ForgotPasswordInput,
  forgotPasswordSchema,
  type Locale,
  type LoginInput,
  loginSchema,
  type SetPasswordInput,
  type SetPasswordLinkInput,
  setPasswordLinkSchema,
  setPasswordSchema,
  type SetPasswordTarget,
  type UpdateLocaleInput,
  updateLocaleSchema,
} from '@cafe/shared';
import type { Request, Response } from 'express';
import type { Actor } from '../../../common/access/actor.js';
import { ENV, type Env } from '../../../config/env.js';
import { CurrentActor, Public, SignedIn } from '../../../core/auth/decorators.js';
import { clearSessionCookie, sessionTokenOf, setSessionCookie } from '../../../core/auth/session-cookie.js';
import { applyAccountLocale, chosenLocale } from '../../../core/i18n/locale-cookie.js';
import { RequestLocale } from '../../../core/i18n/request-locale.js';
import {
  AuthQueries,
  LoginCommand,
  LogoutCommand,
  UpdateLocaleCommand,
} from '../application/auth.use-cases.js';
import {
  ChangePasswordCommand,
  ForgotPasswordCommand,
  SetPasswordCommand,
} from '../application/password.use-cases.js';

@ApiTags('auth')
@Controller()
export class AuthController {
  constructor(
    private readonly login: LoginCommand,
    private readonly logout: LogoutCommand,
    private readonly forgotPassword: ForgotPasswordCommand,
    private readonly setPassword: SetPasswordCommand,
    private readonly changePassword: ChangePasswordCommand,
    private readonly updateLocale: UpdateLocaleCommand,
    private readonly queries: AuthQueries,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Public()
  @Post(API_ROUTES.AUTH_LOGIN)
  @HttpCode(HttpStatus.OK)
  async signIn(
    @Body({ schema: loginSchema }) body: LoginInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CurrentUser> {
    const session = await this.login.execute(body, {
      oldToken: sessionTokenOf(req),
      chosenLocale: chosenLocale(req),
    });
    setSessionCookie(res, session.token, session.expiresAt, this.env);
    applyAccountLocale(req, res, session.user.locale, this.env);
    return session.user;
  }

  /** Công khai: phiên đã hết hạn thì đăng xuất vẫn phải xóa được cookie. */
  @Public()
  @Post(API_ROUTES.AUTH_LOGOUT)
  @HttpCode(HttpStatus.NO_CONTENT)
  async signOut(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.logout.execute(sessionTokenOf(req));
    clearSessionCookie(res, this.env);
  }

  /** Luôn trả lời như nhau, dù email có tài khoản hay không. */
  @Public()
  @Post(API_ROUTES.AUTH_FORGOT_PASSWORD)
  @HttpCode(HttpStatus.NO_CONTENT)
  forgot(
    @Body({ schema: forgotPasswordSchema }) body: ForgotPasswordInput,
    @RequestLocale() locale: Locale,
  ): void {
    this.forgotPassword.execute(body, locale);
  }

  /** POST dù chỉ đọc: mã nằm trong body nên không lọt vào log và lịch sử trình duyệt. */
  @Public()
  @Post(API_ROUTES.AUTH_SET_PASSWORD_CHECK)
  @HttpCode(HttpStatus.OK)
  checkLink(
    @Body({ schema: setPasswordLinkSchema }) { token }: SetPasswordLinkInput,
  ): Promise<SetPasswordTarget> {
    return this.setPassword.check(token);
  }

  @Public()
  @Post(API_ROUTES.AUTH_SET_PASSWORD)
  @HttpCode(HttpStatus.NO_CONTENT)
  setByLink(@Body({ schema: setPasswordSchema }) body: SetPasswordInput): Promise<void> {
    return this.setPassword.execute(body);
  }

  @SignedIn()
  @Post(API_ROUTES.AUTH_CHANGE_PASSWORD)
  @HttpCode(HttpStatus.NO_CONTENT)
  change(
    @Body({ schema: changePasswordSchema }) body: ChangePasswordInput,
    @CurrentActor() actor: Actor,
    @Req() req: Request,
  ): Promise<void> {
    return this.changePassword.execute(body, actor, sessionTokenOf(req));
  }

  @SignedIn()
  @Patch(API_ROUTES.AUTH_LOCALE)
  @HttpCode(HttpStatus.NO_CONTENT)
  async changeLocale(
    @Body({ schema: updateLocaleSchema }) body: UpdateLocaleInput,
    @CurrentActor() actor: Actor,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.updateLocale.execute(body, actor);
    applyAccountLocale(req, res, body.locale, this.env);
  }

  @SignedIn()
  @Get(API_ROUTES.AUTH_ME)
  me(@CurrentActor() actor: Actor): Promise<CurrentUser> {
    return this.queries.currentUser(actor);
  }
}
