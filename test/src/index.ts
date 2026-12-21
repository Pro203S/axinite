import Axinite from "../../dist";
import { config } from "./env";

const app = new Axinite(config);

app.login();