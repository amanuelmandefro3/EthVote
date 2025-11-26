// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

contract Voting {
    struct Candidate {
        string name;
        uint voteCount;
    }

    address public owner;
    Candidate[] public candidates;
    mapping(address => bool) public hasVoted;

    event CandidateAdded(uint indexed candidateIndex, string name);
    event VoteCast(address indexed voter, uint indexed candidateIndex);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can perform this action");
        _;
    }

    modifier hasNotVoted() {
        require(!hasVoted[msg.sender], "You have already voted");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function addCandidate(string memory name) public onlyOwner {
        require(bytes(name).length > 0, "Candidate name cannot be empty");
        candidates.push(Candidate({
            name: name,
            voteCount: 0
        }));
        emit CandidateAdded(candidates.length - 1, name);
    }

    function vote(uint candidateIndex) public hasNotVoted {
        require(candidateIndex < candidates.length, "Invalid candidate index");
        candidates[candidateIndex].voteCount++;
        hasVoted[msg.sender] = true;
        emit VoteCast(msg.sender, candidateIndex);
    }

    function getCandidates() public view returns (Candidate[] memory) {
        return candidates;
    }

    function getWinner() public view returns (string memory) {
        require(candidates.length > 0, "No candidates available");
        
        uint maxVotes = 0;
        uint winnerIndex = 0;
        bool hasTie = false;

        for (uint i = 0; i < candidates.length; i++) {
            if (candidates[i].voteCount > maxVotes) {
                maxVotes = candidates[i].voteCount;
                winnerIndex = i;
                hasTie = false;
            } else if (candidates[i].voteCount == maxVotes && maxVotes > 0) {
                hasTie = true;
            }
        }

        if (hasTie && maxVotes > 0) {
            return "Tie - Multiple candidates have the same vote count";
        }

        return candidates[winnerIndex].name;
    }

    function getCandidateCount() public view returns (uint) {
        return candidates.length;
    }
}

