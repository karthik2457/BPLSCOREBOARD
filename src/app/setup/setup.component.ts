import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatchService } from '../services/match.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-setup',
  templateUrl: './setup.component.html',


  styleUrls: ['./setup.component.css']
})
export class SetupComponent implements OnInit {
  teamA = '';
  teamB = '';
  overs = 5;
  hasOngoingMatch = false;
  matchHistory: any[] = [];

  // ✅ openers
  opener1 = '';
  opener2 = '';
  teamABowlersList = '';
  teamBBowlersList = '';

  // ✅ rule type
  ruleType: 'gully' | 'international' = 'gully';

  constructor(private matchService: MatchService, private router: Router) { }
  ngOnInit() {

    const data = localStorage.getItem('matchData');
    this.matchHistory = this.matchService.getMatchHistory();

    if (data) {
      const parsed = JSON.parse(data);

      if (parsed.match && !parsed.match.isMatchEnded) {
        this.hasOngoingMatch = true; // ✅ show button
      }
    }

  }
  viewMatch(match: any) {
    this.matchService.saveCurrentMatch(match);
    this.router.navigate(['/result']);
  }

  deleteHistory(index: number) {
    const confirmDelete = confirm('Delete this match?');

    if (confirmDelete) {
      this.matchService.deleteHistory(index);
      this.matchHistory = this.matchService.getMatchHistory();
    }
  }
  resumeMatch() {
    this.router.navigate(['/result']);
  }
  deleteMatch() {
    const confirmDelete = confirm('Delete ongoing match?');

    if (confirmDelete) {
      this.matchService.clearMatch();
      this.hasOngoingMatch = false;
    }
  }
  startMatch() {

    if (!this.teamA || !this.teamB) {
      alert('Please enter team names');
      return;
    }

    if (!this.opener1 || !this.opener2) {
      alert('Please enter opening batsmen');
      return;
    }

    const match = {
      teamA: this.teamA,
      teamB: this.teamB,
      totalOvers: this.overs,
      score: 0,
      wickets: 0,
      extras: 0,
      currentOver: 0,
      balls: 0,
      innings: 1,
      isMatchEnded: false,
      ruleType: this.ruleType,

      teamAPlayers: [],
      teamBPlayers: [],

      bowler: {
        name: '',
        balls: 0,
        runs: 0,
        wickets: 0
      },

      teamABowlersList: this.teamABowlersList.split(',').map(b => b.trim()),
      teamBBowlersList: this.teamBBowlersList.split(',').map(b => b.trim()),
      teamABowlers: [],
      teamBBowlers: [],

      striker: {
        name: this.opener1,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0
      },

      nonStriker: {
        name: this.opener2,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0
      }
    };

    // ✅ CLEAR OLD
    localStorage.removeItem('matchData');

    // ✅ SAVE IN matchData (IMPORTANT 🔥)
    const data = {
      match: match,
      currentOverBalls: [],
      oversHistory: []
    };

    localStorage.setItem('matchData', JSON.stringify(data));

    // OPTIONAL (you can keep or remove)
    this.matchService.saveCurrentMatch(match);

    this.router.navigate(['/result']);
  }
}
