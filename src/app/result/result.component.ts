import { Component, OnInit } from '@angular/core';
import { MatchService } from '../services/match.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-result',
  templateUrl: './result.component.html',
  styleUrls: ['./result.component.css']
})
export class ResultComponent implements OnInit {
  showBatsmanPopup = false;
  showNewBowlerPopup = false;
  newBowlerName = '';
  outPlayerName: string = '';
  runOutPlayer: 'striker' | 'nonStriker' = 'striker';
  nextStriker: 'new' | 'old' = 'new';
  newBatsmanName = '';
  showStrikePopup = false;
  tempRunoutData: any = null;
  match: any;
  history: any[] = [];
  private ballLock = false;
  showInnings1 = false;
  showInnings2 = false;
  selectedBowler: string = '';
  strikeDecision: string = '';
  bowlerSaved = false;
  isNoBallActive = false;
  viewMode: 'live' | 'scorecard' = 'live';
  showWicketPopup = false;
  wicketType: 'bowled' | 'caught' | 'runout' = 'bowled';

  runOutRuns = 0;

  currentOverBalls: string[] = [];
  oversHistory: string[][] = [];

  constructor(private matchService: MatchService, private router: Router) { }

  ngOnInit() {
    const data = localStorage.getItem('matchData');

    if (!data) {
      this.router.navigate(['/setup']);
      return;
    }

    const parsed = JSON.parse(data);

    this.match = parsed.match;
    this.currentOverBalls = parsed.currentOverBalls || [];
    this.oversHistory = parsed.oversHistory || [];

    // fallback safety
    if (!this.match) {
      this.router.navigate(['/setup']);
    }
    this.match.bowler = this.match.bowler || {
      name: 'Bowler',
      // balls: 0
    };
    if (!this.match.bowler || !this.match.bowler.name) {


      this.match.bowler = {
        name: this.selectedBowler || 'Bowler',
        balls: 0,
        runs: 0,
        wickets: 0
      };
    }

    // ✅ initialize safely
    this.match.teamAPlayers = this.match.teamAPlayers || [];
    this.match.teamBPlayers = this.match.teamBPlayers || [];
    this.match.teamABowlersList = this.match.teamABowlersList || [];
    this.match.teamBBowlersList = this.match.teamBBowlersList || [];
    this.match.innings = this.match.innings || 1;
    this.match.isMatchEnded = this.match.isMatchEnded || false;
  }


  saveBowlerStats() {

    if (this.bowlerSaved) return; // 🚨 prevent duplicate save

    const list = this.match.innings === 1
      ? this.match.teamBBowlers
      : this.match.teamABowlers;

    let existing = list.find((b: any) => b.name === this.match.bowler.name);

    if (existing) {
      existing.balls += this.match.bowler.balls;
      existing.runs += this.match.bowler.runs;
      existing.wickets += this.match.bowler.wickets;
    } else {
      list.push({ ...this.match.bowler });
    }

    this.bowlerSaved = true; // mark saved
  }

  addNewBatsman() {

    let name = this.newBatsmanName.trim();

    if (!name) {
      name = 'Player ' + (this.match.wickets + 1);
    }

    this.match.striker = {
      name: name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0
    };

    this.newBatsmanName = '';
    this.showBatsmanPopup = false;

    this.save();
  }

  addNoBall() {
    if (this.match.isMatchEnded) return;

    this.saveState();

    // Activate No Ball mode
    this.isNoBallActive = true;

    // Show in UI
    this.currentOverBalls.push('NB');

    // 🟡 INTERNATIONAL RULE
    if (this.match.ruleType === 'international') {
      this.match.score += 1;
      this.match.extras += 1;
    }

    // ❌ Ball NOT counted
    // ❌ updateBall() NOT called

    this.save();
  }

  getEconomy(b: any): number {
    return b.balls ? (b.runs / (b.balls / 6)) : 0;
  }

  //new bowler function
  get bowlerOvers() {
    return `${this.match.currentOver}.${this.match.balls}`;
  }

  getStrikeRate(p: any): number {
    return p.balls ? (p.runs / p.balls) * 100 : 0;
  }

  toggleInnings(innings: number) {
    if (innings === 1) {
      this.showInnings1 = !this.showInnings1;
      this.showInnings2 = false;
    } else {
      this.showInnings2 = !this.showInnings2;
      this.showInnings1 = false;
    }
  }
  // =========================
  // 🔁 SAVE STATE (FIXED DEEP COPY)
  // =========================
  saveState() {
    this.history.push(JSON.parse(JSON.stringify({
      match: this.match,
      currentOverBalls: this.currentOverBalls,
      oversHistory: this.oversHistory
    })));
  }

  undo() {
    if (this.history.length > 0) {
      const prev = this.history.pop();

      this.match = prev.match;
      this.currentOverBalls = prev.currentOverBalls;
      this.oversHistory = prev.oversHistory;

      this.save();
    }
  }

  save() {
    const data = {
      match: this.match,
      currentOverBalls: this.currentOverBalls,
      oversHistory: this.oversHistory
    };

    localStorage.setItem('matchData', JSON.stringify(data));
  }

  // =========================
  // 🏏 PLAYER TRACK
  // =========================
  addPlayer(player: any) {
    const list = this.match.innings === 1
      ? this.match.teamAPlayers
      : this.match.teamBPlayers;

    const existing = list.find((p: any) => p.name === player.name);

    if (!existing) {
      list.push(player);
    }
  }

  addPlayerIfNotExists(player: any) {
    let list = this.match.innings === 1
      ? this.match.teamAPlayers
      : this.match.teamBPlayers;

    if (!list.find((p: any) => p.name === player.name)) {
      list.push(player);
    }
  }

  // =========================
  // 🏏 RUNS
  // =========================
  addRuns(runs: number) {
    console.log('RUN CLICKED');
    if (this.match.isMatchEnded) return;
    this.match.bowler.runs += runs;

    this.saveState();

    this.addPlayer(this.match.striker);
    // =========================
    // 🟡 NO BALL CASE
    // =========================
    if (this.isNoBallActive) {

      // ✅ GULLY → only bat runs
      if (this.match.ruleType === 'gully') {
        this.match.score += runs;
        this.match.striker.runs += runs;
      }

      // ✅ INTERNATIONAL → bat runs + already 1 extra added
      else {
        this.match.score += runs;
        this.match.striker.runs += runs;
      }

      // ❌ Ball NOT counted
      // ❌ striker balls NOT increment

      // UI
      this.currentOverBalls.push(runs.toString());

      // reset no ball
      this.isNoBallActive = false;

      this.save();
      return;
    }

    this.match.score += runs;

    this.match.striker.runs += runs;
    this.match.striker.balls++;

    if (runs === 4) this.match.striker.fours++;
    if (runs === 6) this.match.striker.sixes++;

    this.currentOverBalls.push(runs.toString());

    this.updateBall();

    if (runs % 2 !== 0) this.swapStrike();

    // this.checkOverComplete();
    // this.checkMatchEnd();

    this.save();
  }

  // =========================
  // 🧨 WICKET (FIXED)
  // =========================
  wicket() {
    if (this.match.isMatchEnded) return;

    this.saveState();

    // no-ball case
    if (this.isNoBallActive) {
      this.isNoBallActive = false;
      return;
    }

    // open popup
    this.showWicketPopup = true;
  }

  confirmStrike(finalStriker: 'new' | 'old') {

    const data = this.tempRunoutData;

    if (!data) return;

    if (finalStriker === 'new') {
      this.match.striker = data.newPlayer;
      this.match.nonStriker = data.otherPlayer;
    } else {
      this.match.striker = data.otherPlayer;
      this.match.nonStriker = data.newPlayer;
    }

    this.updateBall();

    // reset
    this.tempRunoutData = null;
    this.showStrikePopup = false;
    this.runOutRuns = 0;
    this.newBatsmanName = '';

    this.save();
  }
  cancelNewBowler() {
    this.newBowlerName = '';
    this.showNewBowlerPopup = false;

    // restore previous bowler instead of clearing
    this.selectedBowler = this.match.bowler?.name || '';
  }
  confirmWicket() {

    let name = this.newBatsmanName.trim();
    if (!name) {
      name = 'Player ' + (this.match.wickets + 1);
    }

    let dismissal = '';

    // =========================
    // 🧨 RUN OUT
    // =========================
    if (this.wicketType === 'runout') {

      const runs = Number(this.runOutRuns) || 0;

      this.match.score += runs;
      this.match.striker.runs += runs;
      this.match.striker.balls++;

      this.currentOverBalls.push(runs > 0 ? runs + 'W' : 'W');

      this.match.wickets++;

      // identify players
      let outPlayer;
      let otherPlayer;

      if (this.runOutPlayer === 'striker') {
        outPlayer = this.match.striker;
        otherPlayer = this.match.nonStriker;
      } else {
        outPlayer = this.match.nonStriker;
        otherPlayer = this.match.striker;
      }

      outPlayer.dismissal = 'run out';
      this.addPlayerIfNotExists({ ...outPlayer });

      // prepare new batsman
      let name = this.newBatsmanName.trim();
      if (!name) {
        name = 'Player ' + (this.match.wickets + 1);
      }

      const newPlayer = {
        name: name,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0
      };

      // 🧠 STORE TEMP DATA
      this.tempRunoutData = {
        runs,
        outPlayer,
        otherPlayer,
        newPlayer
      };

      // 👉 SHOW STRIKE POPUP
      this.showStrikePopup = true;
      this.showWicketPopup = false;

      return;
    }
    // =========================
    // 🎯 BOWLED
    // =========================
    else if (this.wicketType === 'bowled') {

      this.match.wickets++;

      this.match.striker.balls++;
      this.match.bowler.wickets++;
      this.currentOverBalls.push('W');

      dismissal = `b ${this.match.bowler?.name || 'Bowler'}`;

      this.updateBall();
    }

    // =========================
    // 🧤 CAUGHT
    // =========================
    else if (this.wicketType === 'caught') {

      this.match.wickets++;

      this.match.striker.balls++;
      this.match.bowler.wickets++;

      this.currentOverBalls.push('W');

      dismissal = `c & b ${this.match.bowler?.name || 'Bowler'}`;

      this.updateBall();
    }

    // =========================
    // SAVE DISMISSAL
    // =========================
    this.match.striker.dismissal = dismissal;

    this.addPlayerIfNotExists(this.match.striker);

    // =========================
    // NEW BATSMAN
    // =========================
    this.match.striker = {
      name: name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0
    };

    // reset
    this.runOutRuns = 0;
    this.newBatsmanName = '';
    this.wicketType = 'bowled';
    this.showWicketPopup = false;

    this.save();
  }

  // =========================
  // 🟡 WIDE (FIXED RULE)
  // =========================
  addWide() {
    if (this.match.isMatchEnded) return;

    this.saveState();

    if (this.match.ruleType === 'international') {
      this.match.score += 1;
      this.match.extras += 1;
      this.currentOverBalls.push('Wd');
    } else {
      // ✅ GULLY → NO RUN
      this.currentOverBalls.push('Wd*');
    }

    this.save();
  }

  // =========================
  // 🔄 BALL SYSTEM (FIXED)
  // =========================
  isProcessing = false;

  updateBall() {

    if (this.ballLock) return;
    this.ballLock = true;

    this.match.balls++;
    this.match.bowler.balls++;

    // ✅ OVER COMPLETE
    if (this.match.balls === 6) {
      this.saveBowlerStats();
      // save over history
      this.oversHistory.push([...this.currentOverBalls]);
      this.currentOverBalls = [];

      // ✅ SAVE CURRENT BOWLER DATA


      // next over
      this.match.currentOver++;
      this.match.balls = 0;

      this.swapStrike();

      // ✅ ASK NEW BOWLER

      this.match.bowler = {
        name: this.selectedBowler || 'Bowler',
        balls: 0,
        runs: 0,
        wickets: 0
      };
    }

    this.checkMatchEnd();

    setTimeout(() => {
      this.ballLock = false;
    }, 0);
  }

  // =========================
  // 🔁 STRIKE
  // =========================
  swapStrike() {
    const temp = this.match.striker;
    this.match.striker = this.match.nonStriker;
    this.match.nonStriker = temp;
  }

  // =========================
  // 📊 OVER COMPLETE
  // =========================
  // checkOverComplete() {
  //   if (this.match.balls === 0 && this.currentOverBalls.length > 0) {
  //     this.oversHistory.push([...this.currentOverBalls]);
  //     this.currentOverBalls = [];
  //   }
  // }

  // =========================
  // 🧠 MATCH LOGIC (FIXED)
  // =========================
  checkMatchEnd() {

    const totalBalls =
      this.match.currentOver * 6 + this.match.balls;

    // innings end
    if (totalBalls === this.match.totalOvers * 6) {
      this.endInnings();
      return; // ❗ IMPORTANT (stop further execution)
    }

    // chase complete
    if (
      this.match.innings === 2 &&
      this.match.score >= this.match.target
    ) {
      this.match.isMatchEnded = true;
      this.decideWinner();
    }
  }

  endInnings() {

    if (this.match.innings === 1) {

      this.match.target = this.match.score + 1;

      this.match.innings = 2;

      // 🔥 Ask new openers for 2nd innings
      const opener1 = prompt('Enter Team B Opener 1');
      const opener2 = prompt('Enter Team B Opener 2');

      this.match.striker = {
        name: opener1 || 'Player 1',
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0
      };

      this.match.nonStriker = {
        name: opener2 || 'Player 2',
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0
      };

      // reset
      this.match.score = 0;
      this.match.wickets = 0;
      this.match.currentOver = 0;
      this.match.balls = 0;

      this.currentOverBalls = [];
      this.oversHistory = [];

      alert('2nd Innings Started');

    } else {
      this.match.isMatchEnded = true;
      this.decideWinner();
      // 🔥 SUPER OVER DRAW CHECK AGAIN
      if (this.match.isSuperOver && this.match.result === 'Match Draw 🤝') {
        alert('Super Over also tied! 😱');
      }
    }

    this.save();
  }
  decideWinner() {

    // 🟡 TIE CONDITION
    if (this.match.score === this.match.target - 1) {
      this.match.result = `Match Draw 🤝`;
      return;
    }

    // 🟢 TEAM B WON (chasing)
    if (this.match.score >= this.match.target) {
      const wicketsLeft = 10 - this.match.wickets;
      this.match.result = `${this.match.teamB} won by ${wicketsLeft} wickets`;
    }

    // 🔴 TEAM A WON (defending)
    else {
      const runsShort = this.match.target - this.match.score - 1;
      this.match.result = `${this.match.teamA} won by ${runsShort} runs`;
    }
    this.matchService.saveMatchToHistory(this.match);
  }

  currentBowlerList() {
    return this.match.innings === 1
      ? this.match.teamBBowlersList
      : this.match.teamABowlersList;
  }
  changeBowler() {

    // 👉 If user selects "Add New Bowler"
    if (this.selectedBowler === '__new__') {
      this.showNewBowlerPopup = true;
      return;
    }

    if (!this.selectedBowler) return;

    this.saveBowlerStats(); // save old bowler

    this.match.bowler = {
      name: this.selectedBowler,
      balls: 0,
      runs: 0,
      wickets: 0
    };

    this.bowlerSaved = false;
  }

  addNewBowler() {

    let name = this.newBowlerName.trim();

    if (!name) {
      name = 'Bowler ' + Math.floor(Math.random() * 100);
    }

    // 🔥 Add to correct team list
    if (this.match.innings === 1) {
      this.match.teamBBowlersList.push(name);
    } else {
      this.match.teamABowlersList.push(name);
    }

    // 👉 Set as current bowler
    this.selectedBowler = name;

    this.match.bowler = {
      name: name,
      balls: 0,
      runs: 0,
      wickets: 0
    };

    this.bowlerSaved = false;

    // reset
    this.newBowlerName = '';
    this.showNewBowlerPopup = false;

    this.save();
  }

  getMVP() {
    const allPlayers = [
      ...(this.match.teamAPlayers || []),
      ...(this.match.teamBPlayers || [])
    ];

    if (!allPlayers.length) return null;

    // sort by runs first, then strike rate
    return allPlayers.sort((a: any, b: any) => {
      const srA = a.balls ? (a.runs / a.balls) * 100 : 0;
      const srB = b.balls ? (b.runs / b.balls) * 100 : 0;

      return (b.runs - a.runs) || (srB - srA);
    })[0];
  }



  // =========================
  // 📊 STATS
  // =========================
  get oversDisplay() {
    return `${this.match.currentOver}.${this.match.balls}`;
  }

  get currentRunRate() {
    const balls = this.match.currentOver * 6 + this.match.balls;
    return balls ? (this.match.score / balls) * 6 : 0;
  }


  get requiredRunRate() {
    if (this.match.innings !== 2) return 0;

    const runsLeft = this.match.target - this.match.score;

    const ballsLeft =
      this.match.totalOvers * 6 -
      (this.match.currentOver * 6 + this.match.balls);

    return ballsLeft > 0 ? (runsLeft / ballsLeft) * 6 : 0;
  }
  getBowlerOvers(balls: number): string {
    return `${Math.floor(balls / 6)}.${balls % 6}`;
  }

  // =========================
  // 🔁 NEW MATCH
  // =========================
  newMatch() {
    const confirmReset = confirm('Start a new match? Current data will be lost.');
    if (confirmReset) {
      this.matchService.clearMatch();
      this.router.navigate(['/setup']);
    }
  }

  startSuperOver() {

    alert('🔥 SUPER OVER STARTED');

    // reset match for super over
    this.match.isSuperOver = true;
    this.match.innings = 1;

    this.match.totalOvers = 1; // only 1 over

    this.match.score = 0;
    this.match.wickets = 0;
    this.match.currentOver = 0;
    this.match.balls = 0;
    this.match.extras = 0;

    this.match.target = 0;
    this.match.result = '';
    this.match.isMatchEnded = false;

    // reset batsmen
    this.match.striker = {
      name: 'Player 1',
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0
    };

    this.match.nonStriker = {
      name: 'Player 2',
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0
    };

    // reset bowler
    this.match.bowler = {
      name: 'Bowler',
      balls: 0,
      runs: 0,
      wickets: 0
    };

    // reset UI data
    this.currentOverBalls = [];
    this.oversHistory = [];
    this.history = [];

    this.save();
  }
}