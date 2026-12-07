import { NextResponse } from "next/server";
import { newCaptcha } from "../../../lib/captcha";

export const dynamic = "force-dynamic";
export const GET = () => NextResponse.json(newCaptcha());
